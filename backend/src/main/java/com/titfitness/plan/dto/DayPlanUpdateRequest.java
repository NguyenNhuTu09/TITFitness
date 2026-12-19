package com.titfitness.plan.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

/**
 * Note and extra calories of a day (eaten or burned outside the planned items). A null field is left unchanged.
 */
public record DayPlanUpdateRequest(
          @Size(max = 2000) String note,
          @PositiveOrZero @Max(20_000) Integer extraCaloIn,
          @PositiveOrZero @Max(20_000) Integer extraCaloOut) {
}
