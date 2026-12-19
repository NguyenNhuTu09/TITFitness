package com.titfitness.plan;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import com.titfitness.common.exception.ResourceNotFoundException;
import com.titfitness.common.security.CurrentUser;
import com.titfitness.exercise.ExerciseRepository;
import com.titfitness.food.FoodRepository;
import com.titfitness.plan.dto.DayPlanResponse;
import com.titfitness.plan.dto.DayPlanUpdateRequest;
import com.titfitness.plan.dto.PlanDuplicateRequest;
import com.titfitness.plan.dto.PlanItemRequest;
import com.titfitness.plan.dto.PlanItemUpdateRequest;
import com.titfitness.plan.dto.PlanRequest;
import com.titfitness.plan.dto.PlanResponse;
import com.titfitness.plan.dto.PlanUpdateRequest;

import lombok.RequiredArgsConstructor;

/**
 * Plans are private: only the owner (or an admin) can read or change them. Someone else's plan, day or item
 * answers 404, not 403, so the API does not reveal which ids exist.
 *
 * <p>Items are changed with single atomic updates on the day document ($push, $pull, positional $set), so two
 * quick changes from the UI (e.g. ticking two meals) never overwrite each other.
 */
@Service
@RequiredArgsConstructor
public class PlanService {

     private static final String ITEMS = "items";

     private final PlanRepository planRepository;
     private final DayPlanRepository dayPlanRepository;
     private final FoodRepository foodRepository;
     private final ExerciseRepository exerciseRepository;
     private final MongoTemplate mongoTemplate;
     private final Clock clock;

     public List<PlanResponse> findMine(CurrentUser currentUser) {
          List<Plan> plans = planRepository.findByUserIdOrderByDayStartDesc(currentUser.id());
          Map<String, List<DayPlan>> daysByPlan = dayPlanRepository
                    .findByPlanIdIn(plans.stream().map(Plan::getId).toList()).stream()
                    .collect(Collectors.groupingBy(DayPlan::getPlanId));
          return plans.stream().map(plan -> toResponse(plan, daysByPlan.getOrDefault(plan.getId(), List.of()))).toList();
     }

     public PlanResponse findById(String id, CurrentUser currentUser) {
          Plan plan = getOwnedPlan(id, currentUser);
          return toResponse(plan, dayPlanRepository.findByPlanIdOrderByDateAsc(plan.getId()));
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
          dayPlanRepository.saveAll(emptyDays(saved));
          return toResponse(saved, List.of());
     }

     public PlanResponse update(String id, PlanUpdateRequest request, CurrentUser currentUser) {
          Plan plan = getOwnedPlan(id, currentUser);
          if (request.planName() != null) {
               plan.setPlanName(request.planName().trim());
          }
          if (request.descPlan() != null) {
               plan.setDescPlan(request.descPlan());
          }
          if (request.status() != null) {
               plan.setStatus(request.status());
          }
          Plan saved = planRepository.save(plan);
          return toResponse(saved, dayPlanRepository.findByPlanIdOrderByDateAsc(saved.getId()));
     }

     /** Copies the plan to new dates: same days and items (not done), no notes or extra calories. */
     public PlanResponse duplicate(String id, PlanDuplicateRequest request, CurrentUser currentUser) {
          Plan source = getOwnedPlan(id, currentUser);
          long length = ChronoUnit.DAYS.between(source.getDayStart(), source.getDayEnd());
          Plan copy = new Plan();
          copy.setUserId(currentUser.id());
          copy.setPlanName(request.planName() != null && !request.planName().isBlank()
                    ? request.planName().trim()
                    : source.getPlanName() + " (bản sao)");
          copy.setDescPlan(source.getDescPlan());
          copy.setDayStart(request.dayStart());
          copy.setDayEnd(request.dayStart().plusDays(length));
          copy.setStatus(PlanStatus.IN_PROGRESS);
          Plan saved = planRepository.save(copy);

          List<DayPlan> sourceDays = dayPlanRepository.findByPlanIdOrderByDateAsc(source.getId());
          List<DayPlan> days = emptyDays(saved);
          for (DayPlan sourceDay : sourceDays) {
               int offset = (int) ChronoUnit.DAYS.between(source.getDayStart(), sourceDay.getDate());
               if (offset >= 0 && offset < days.size() && sourceDay.getItems() != null) {
                    days.get(offset).setItems(new ArrayList<>(
                              sourceDay.getItems().stream().map(PlanItemFactory::copyOf).toList()));
               }
          }
          dayPlanRepository.saveAll(days);
          return toResponse(saved, days);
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
          DayPlan day = getOwnedDay(planId, dayId, currentUser);
          if (request.note() != null) {
               day.setNote(request.note());
          }
          if (request.extraCaloIn() != null) {
               day.setExtraCaloIn(request.extraCaloIn());
          }
          if (request.extraCaloOut() != null) {
               day.setExtraCaloOut(request.extraCaloOut());
          }
          return DayPlanResponse.from(dayPlanRepository.save(day));
     }

     /** Adds a meal or workout, copying its name, image and calories from the catalog. */
     public DayPlanResponse addItem(String planId, String dayId, PlanItemRequest request, CurrentUser currentUser) {
          DayPlan day = getOwnedDay(planId, dayId, currentUser);
          PlanItem item = switch (request.kind()) {
               case MEAL -> PlanItemFactory.meal(foodRepository.findById(request.refId())
                         .orElseThrow(() -> new ResourceNotFoundException("Food " + request.refId() + " not found")),
                         request);
               case WORKOUT -> PlanItemFactory.workout(exerciseRepository.findById(request.refId())
                         .orElseThrow(() -> new ResourceNotFoundException("Exercise " + request.refId() + " not found")),
                         request);
          };
          mongoTemplate.updateFirst(Query.query(Criteria.where("_id").is(day.getId())),
                    new Update().push(ITEMS, item), DayPlan.class);
          return DayPlanResponse.from(reload(day.getId()));
     }

     /**
      * Changes an item in place, or moves it to another day of the same plan when {@code dayId} is given.
      *
      * @return the day the item is in afterwards
      */
     public DayPlanResponse updateItem(String planId, String dayId, String itemId, PlanItemUpdateRequest request,
               CurrentUser currentUser) {
          DayPlan day = getOwnedDay(planId, dayId, currentUser);
          PlanItem item = findItem(day, itemId);
          apply(request, item);

          if (request.dayId() != null && !request.dayId().equals(day.getId())) {
               DayPlan target = getOwnedDay(planId, request.dayId(), currentUser);
               mongoTemplate.updateFirst(Query.query(Criteria.where("_id").is(day.getId())),
                         new Update().pull(ITEMS, Query.query(Criteria.where("id").is(itemId)).getQueryObject()),
                         DayPlan.class);
               mongoTemplate.updateFirst(Query.query(Criteria.where("_id").is(target.getId())),
                         new Update().push(ITEMS, item), DayPlan.class);
               return DayPlanResponse.from(reload(target.getId()));
          }

          var result = mongoTemplate.updateFirst(
                    Query.query(Criteria.where("_id").is(day.getId()).and("items.id").is(itemId)),
                    new Update().set("items.$[it]", item).filterArray(Criteria.where("it.id").is(itemId)),
                    DayPlan.class);
          if (result.getMatchedCount() == 0) {
               throw new ResourceNotFoundException("Item " + itemId + " not found"); // removed meanwhile
          }
          return DayPlanResponse.from(reload(day.getId()));
     }

     public DayPlanResponse deleteItem(String planId, String dayId, String itemId, CurrentUser currentUser) {
          DayPlan day = getOwnedDay(planId, dayId, currentUser);
          findItem(day, itemId);
          mongoTemplate.updateFirst(Query.query(Criteria.where("_id").is(day.getId())),
                    new Update().pull(ITEMS, Query.query(Criteria.where("id").is(itemId)).getQueryObject()),
                    DayPlan.class);
          return DayPlanResponse.from(reload(day.getId()));
     }

     private void apply(PlanItemUpdateRequest request, PlanItem item) {
          if (Boolean.TRUE.equals(request.done()) && Boolean.TRUE.equals(request.skipped())) {
               throw new IllegalArgumentException("an item can't be done and skipped at once");
          }
          if (request.done() != null && request.done() != item.isDone()) {
               item.setDone(request.done());
               item.setDoneAt(request.done() ? Instant.now(clock) : null);
               if (request.done()) {
                    item.setSkipped(false);
               }
          }
          if (request.skipped() != null) {
               item.setSkipped(request.skipped());
               if (request.skipped()) {
                    item.setDone(false);
                    item.setDoneAt(null);
               }
          }
          if (request.time() != null) {
               item.setTime(request.time());
          }
          if (request.note() != null) {
               item.setNote(request.note().isBlank() ? null : request.note());
          }
          if (item.getKind() == PlanItem.Kind.MEAL) {
               if (request.mealType() != null) {
                    item.setMealType(request.mealType());
               }
               if (request.servings() != null) {
                    item.setServings(request.servings());
               }
          } else {
               if (request.minutes() != null) {
                    item.setMinutes(request.minutes());
               }
               if (request.sets() != null) {
                    item.setSets(request.sets());
               }
               if (request.reps() != null) {
                    item.setReps(request.reps());
               }
          }
          PlanItemFactory.recalculate(item);
     }

     private static PlanItem findItem(DayPlan day, String itemId) {
          return (day.getItems() == null ? List.<PlanItem>of() : day.getItems()).stream()
                    .filter(item -> itemId.equals(item.getId()))
                    .findFirst()
                    .orElseThrow(() -> new ResourceNotFoundException("Item " + itemId + " not found"));
     }

     private DayPlan reload(String dayId) {
          return dayPlanRepository.findById(dayId)
                    .orElseThrow(() -> new ResourceNotFoundException("Day " + dayId + " not found"));
     }

     private PlanResponse toResponse(Plan plan, List<DayPlan> days) {
          int items = 0;
          int done = 0;
          for (DayPlan day : days) {
               if (day.getItems() != null) {
                    items += (int) day.getItems().stream().filter(PlanItem::isPlanned).count();
                    done += (int) day.getItems().stream().filter(PlanItem::isDone).count();
               }
          }
          return PlanResponse.from(plan, items, done);
     }

     private static List<DayPlan> emptyDays(Plan plan) {
          List<DayPlan> days = new ArrayList<>();
          int dayNumber = 1;
          for (LocalDate date = plan.getDayStart(); !date.isAfter(plan.getDayEnd()); date = date.plusDays(1)) {
               DayPlan day = new DayPlan();
               day.setPlanId(plan.getId());
               day.setDayName("Ngày thứ " + dayNumber++);
               day.setDate(date);
               days.add(day);
          }
          return days;
     }

     private DayPlan getOwnedDay(String planId, String dayId, CurrentUser currentUser) {
          Plan plan = getOwnedPlan(planId, currentUser);
          return dayPlanRepository.findById(dayId)
                    .filter(found -> plan.getId().equals(found.getPlanId()))
                    .orElseThrow(() -> new ResourceNotFoundException("Day " + dayId + " not found in plan " + planId));
     }

     private Plan getOwnedPlan(String id, CurrentUser currentUser) {
          return planRepository.findById(id)
                    .filter(plan -> currentUser.isAdmin() || currentUser.id().equals(plan.getUserId()))
                    .orElseThrow(() -> new ResourceNotFoundException("Plan " + id + " not found"));
     }
}
