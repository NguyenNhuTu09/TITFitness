package com.titfitness.plan.dto;

import java.time.Instant;
import java.time.LocalDate;

import com.titfitness.plan.Plan;
import com.titfitness.plan.PlanStatus;

public record PlanResponse(
          String id,
          String userId,
          String planName,
          LocalDate dayStart,
          LocalDate dayEnd,
          String descPlan,
          PlanStatus status,
          Instant createdAt,
          int itemCount,
          int doneCount,
          int progress) {

     /**
      * @param itemCount meals and workouts over all days
      * @param doneCount how many of them are done; {@code progress} is the percentage, 0 when there are no items
      */
     public static PlanResponse from(Plan plan, int itemCount, int doneCount) {
          int progress = itemCount == 0 ? 0 : (int) Math.round(100.0 * doneCount / itemCount);
          return new PlanResponse(plan.getId(), plan.getUserId(), plan.getPlanName(), plan.getDayStart(),
                    plan.getDayEnd(), plan.getDescPlan(), plan.getStatus(), plan.getCreatedAt(), itemCount, doneCount,
                    progress);
     }
}
