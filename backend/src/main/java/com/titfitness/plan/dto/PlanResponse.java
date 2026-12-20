package com.titfitness.plan.dto;

import java.time.Instant;
import java.time.LocalDate;

import com.titfitness.common.visibility.Visibility;
import com.titfitness.plan.Plan;
import com.titfitness.plan.PlanStatus;
import com.titfitness.user.dto.PublicUserResponse;

/**
 * @param doneCount  0 for anyone but the owner (progress is private)
 * @param mine       the caller owns the plan (only then can it be changed)
 * @param copiedFrom the other user's plan this one was copied from, or {@code null}
 */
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
          int progress,
          Visibility visibility,
          PublicUserResponse owner,
          boolean mine,
          int copyCount,
          CopiedFrom copiedFrom) {

     public record CopiedFrom(String planId, PublicUserResponse owner) {
     }

     /**
      * @param itemCount meals and workouts over all days
      * @param doneCount how many of them are done; {@code progress} is the percentage, 0 when there are no items
      */
     public static PlanResponse from(Plan plan, int itemCount, int doneCount, PublicUserResponse owner, boolean mine,
               PublicUserResponse copiedFromOwner) {
          int done = mine ? doneCount : 0;
          int progress = itemCount == 0 ? 0 : (int) Math.round(100.0 * done / itemCount);
          return new PlanResponse(plan.getId(), plan.getUserId(), plan.getPlanName(), plan.getDayStart(),
                    plan.getDayEnd(), plan.getDescPlan(), plan.getStatus(), plan.getCreatedAt(), itemCount, done,
                    progress, plan.getVisibility() == null ? Visibility.PRIVATE : plan.getVisibility(), owner, mine,
                    plan.getCopyCount(),
                    plan.getCopiedFrom() == null ? null
                              : new CopiedFrom(plan.getCopiedFrom().planId(), copiedFromOwner));
     }
}
