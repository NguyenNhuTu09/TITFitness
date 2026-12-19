package com.titfitness.user.body.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;

/** @param date defaults to today */
public record BodyLogRequest(
          @PastOrPresent LocalDate date,
          @NotNull @DecimalMin("25.0") @DecimalMax("350.0") Double weightKg,
          @Size(max = 500) String note) {
}
