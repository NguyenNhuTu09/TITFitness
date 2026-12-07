package com.titfitness.plan.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record DayPlanUpdateRequest(
          @Size(max = 2000) String note,
          @NotNull @PositiveOrZero @Max(20_000) Integer caloIn,
          @NotNull @PositiveOrZero @Max(20_000) Integer caloOut) {
}
