package com.titfitness.plan;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;

import com.titfitness.common.exception.ResourceNotFoundException;
import com.titfitness.common.security.CurrentUser;
import com.titfitness.plan.dto.DayPlanResponse;
import com.titfitness.plan.dto.DayPlanUpdateRequest;
import com.titfitness.plan.dto.PlanRequest;
import com.titfitness.plan.dto.PlanResponse;

import lombok.RequiredArgsConstructor;

/** Plans are private: only the owner (or an admin) can read or change them. */
@Service
@RequiredArgsConstructor
public class PlanService {

     private final PlanRepository planRepository;
     private final DayPlanRepository dayPlanRepository;

     public List<PlanResponse> findMine(CurrentUser currentUser) {
          return planRepository.findByUserIdOrderByDayStartDesc(currentUser.id()).stream()
                    .map(PlanResponse::from)
                    .toList();
     }

     public PlanResponse findById(String id, CurrentUser currentUser) {
          return PlanResponse.from(getOwnedPlan(id, currentUser));
     }

     /** Creates the plan and one empty day plan per calendar day, saved in a single batch insert. */
     public PlanResponse create(PlanRequest request, CurrentUser currentUser) {
          Plan plan = new Plan();
          plan.setUserId(currentUser.id());
          plan.setPlanName(request.planName());
          plan.setDayStart(request.dayStart());
          plan.setDayEnd(request.dayEnd());
          plan.setDescPlan(request.descPlan());
          plan.setStatus(PlanStatus.IN_PROGRESS);
          Plan saved = planRepository.save(plan);

          List<DayPlan> days = new ArrayList<>();
          int dayNumber = 1;
          for (LocalDate date = saved.getDayStart(); !date.isAfter(saved.getDayEnd()); date = date.plusDays(1)) {
               DayPlan day = new DayPlan();
               day.setPlanId(saved.getId());
               day.setDayName("Ngày thứ " + dayNumber++);
               day.setDate(date);
               days.add(day);
          }
          dayPlanRepository.saveAll(days);
          return PlanResponse.from(saved);
     }

     public void delete(String id, CurrentUser currentUser) {
          Plan plan = getOwnedPlan(id, currentUser);
          dayPlanRepository.deleteByPlanId(plan.getId());
          planRepository.delete(plan);
     }

     public List<DayPlanResponse> findDays(String planId, CurrentUser currentUser) {
          Plan plan = getOwnedPlan(planId, currentUser);
          return dayPlanRepository.findByPlanIdOrderByDateAsc(plan.getId()).stream()
                    .map(DayPlanResponse::from)
                    .toList();
     }

     public DayPlanResponse updateDay(String planId, String dayId, DayPlanUpdateRequest request,
               CurrentUser currentUser) {
          Plan plan = getOwnedPlan(planId, currentUser);
          DayPlan day = dayPlanRepository.findById(dayId)
                    .filter(found -> plan.getId().equals(found.getPlanId()))
                    .orElseThrow(() -> new ResourceNotFoundException("Day " + dayId + " not found in plan " + planId));
          day.setNote(request.note());
          day.setCaloIn(request.caloIn());
          day.setCaloOut(request.caloOut());
          return DayPlanResponse.from(dayPlanRepository.save(day));
     }

     /**
      * Someone else's plan answers 404, not 403, so the API does not reveal which plan ids exist.
      */
     private Plan getOwnedPlan(String id, CurrentUser currentUser) {
          return planRepository.findById(id)
                    .filter(plan -> currentUser.isAdmin() || currentUser.id().equals(plan.getUserId()))
                    .orElseThrow(() -> new ResourceNotFoundException("Plan " + id + " not found"));
     }
}
