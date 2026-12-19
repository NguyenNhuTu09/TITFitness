package com.titfitness.plan.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Copies a plan to new dates: same number of days, same items (not done), no extra calories or notes.
 *
 * @param planName defaults to the original name followed by " (bản sao)"
 */
public record PlanDuplicateRequest(@NotNull LocalDate dayStart, @Size(max = 150) String planName) {
}
