package com.titfitness.plan.dto;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

import com.titfitness.common.visibility.Visibility;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** @param visibility optional; the author's default for plans when missing */
public record PlanRequest(
          @NotBlank @Size(max = 150) String planName,
          @NotNull LocalDate dayStart,
          @NotNull LocalDate dayEnd,
          @Size(max = 2000) String descPlan,
          Visibility visibility) {

     public static final int MAX_DAYS = 366;

     /** One day plan is created per day, so the range is capped to keep a single request bounded. */
     @AssertTrue(message = "dayEnd must not be before dayStart, and a plan can span at most 366 days")
     public boolean isDateRangeValid() {
          if (dayStart == null || dayEnd == null) {
               return true; // reported by @NotNull
          }
          long days = ChronoUnit.DAYS.between(dayStart, dayEnd) + 1;
          return days >= 1 && days <= MAX_DAYS;
     }
}
