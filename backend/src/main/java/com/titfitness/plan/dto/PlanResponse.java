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
          Instant createdAt) {

     public static PlanResponse from(Plan plan) {
          return new PlanResponse(plan.getId(), plan.getUserId(), plan.getPlanName(), plan.getDayStart(),
                    plan.getDayEnd(), plan.getDescPlan(), plan.getStatus(), plan.getCreatedAt());
     }
}
