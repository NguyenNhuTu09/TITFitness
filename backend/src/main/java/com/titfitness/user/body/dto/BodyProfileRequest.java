package com.titfitness.user.body.dto;

import com.titfitness.user.body.ActivityLevel;
import com.titfitness.user.body.Goal;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

/** Replaces the whole body profile; a null field clears it. */
public record BodyProfileRequest(
          @Min(80) @Max(250) Integer heightCm,
          @DecimalMin("25.0") @DecimalMax("350.0") Double weightKg,
          ActivityLevel activityLevel,
          Goal goal,
          @Min(800) @Max(6000) Integer dailyCalorieTarget) {
}
