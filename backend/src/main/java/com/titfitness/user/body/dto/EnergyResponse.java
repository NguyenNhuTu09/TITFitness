package com.titfitness.user.body.dto;

import java.util.List;

import com.titfitness.user.body.Goal;

/**
 * Daily energy needs in kcal. When {@code missing} is not empty, bmr, tdee and suggestedTarget are null and
 * {@code missing} lists the profile fields to fill in (birthDate, heightCm, weightKg, activityLevel).
 *
 * @param target the user's own target if set, otherwise the suggested one
 */
public record EnergyResponse(Integer bmr, Integer tdee, Integer suggestedTarget, Integer target, Goal goal,
          List<String> missing) {
}
