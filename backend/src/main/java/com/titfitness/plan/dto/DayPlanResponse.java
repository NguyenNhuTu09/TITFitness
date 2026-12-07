package com.titfitness.plan.dto;

import java.time.LocalDate;

import com.titfitness.plan.DayPlan;

public record DayPlanResponse(
          String id,
          String planId,
          String dayName,
          LocalDate date,
          String note,
          Integer caloIn,
          Integer caloOut) {

     public static DayPlanResponse from(DayPlan day) {
          return new DayPlanResponse(day.getId(), day.getPlanId(), day.getDayName(), day.getDate(), day.getNote(),
                    day.getCaloIn(), day.getCaloOut());
     }
}
