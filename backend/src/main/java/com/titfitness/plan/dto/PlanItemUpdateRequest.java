package com.titfitness.plan.dto;

import java.time.LocalTime;

import com.titfitness.plan.PlanItem;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

/**
 * Changes an item; only the fields sent (not null) change.
 *
 * @param done  marks the item as eaten / trained (or not)
 * @param dayId moves the item to another day of the same plan
 */
public record PlanItemUpdateRequest(
          Boolean done,
          Boolean skipped,
          PlanItem.MealType mealType,
          @DecimalMin("0.25") @DecimalMax("20") Double servings,
          @Min(1) @Max(600) Integer minutes,
          @Min(1) @Max(50) Integer sets,
          @Min(1) @Max(500) Integer reps,
          LocalTime time,
          @Size(max = 500) String note,
          String dayId) {
}
