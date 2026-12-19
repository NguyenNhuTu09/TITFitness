package com.titfitness.plan.dto;

import java.time.LocalTime;

import com.titfitness.plan.PlanItem;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Adds a meal (food) or workout (exercise) to a day.
 *
 * @param refId    id of the food or exercise
 * @param mealType meals only, default SNACK
 * @param servings meals only, default 1
 * @param minutes  workouts only, default the exercise's own duration
 */
public record PlanItemRequest(
          @NotNull PlanItem.Kind kind,
          @NotBlank String refId,
          PlanItem.MealType mealType,
          @DecimalMin("0.25") @DecimalMax("20") Double servings,
          @Min(1) @Max(600) Integer minutes,
          @Min(1) @Max(50) Integer sets,
          @Min(1) @Max(500) Integer reps,
          LocalTime time,
          @Size(max = 500) String note) {
}
