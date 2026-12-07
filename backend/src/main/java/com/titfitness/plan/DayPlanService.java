package com.titfitness.plan;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.titfitness.common.exception.ResourceNotFoundException;

import java.util.List;

@Service
@Transactional
public class DayPlanService {

     @Autowired 
     private DayPlanRepository dayPlanRepository;

     public List<DayPlan> listPlans(){
          List<DayPlan> listDayPlan = dayPlanRepository.findAll();
          return listDayPlan;
     }

     public void deleteDayPlan(String theId){
          dayPlanRepository.deleteById(theId);
     }

     public DayPlan getSingleDayPlan(String theId) throws ResourceNotFoundException{
          DayPlan dayPlanSearch = dayPlanRepository.findDayPlanById(theId);
          if(dayPlanSearch == null){
               throw new ResourceNotFoundException("Ngày kế hoạch không tồn tại");
          }
          return dayPlanSearch;
     }

     

}
