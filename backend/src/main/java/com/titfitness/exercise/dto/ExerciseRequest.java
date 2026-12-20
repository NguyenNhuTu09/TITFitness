package com.titfitness.exercise.dto;

import java.util.List;

import com.titfitness.common.visibility.Visibility;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

/**
 * Body for creating or replacing an exercise. The author is taken from the access token.
 *
 * @param visibility when missing: the author's default on create, unchanged on update
 */
public record ExerciseRequest(
          @NotBlank @Size(max = 150) String nameExer,
          @NotBlank @Size(max = 50) String typeExer,
          @Size(max = 500) String imageExer,
          @Size(max = 255) String support,
          @Positive @Max(1000) Integer ration,
          @NotNull @PositiveOrZero @Max(10_000) Integer calo,
          @NotNull @Positive @Max(600) Integer time,
          @Size(max = 50) String difficulty,
          @Size(max = 255) String targetAudience,
          @Size(max = 5000) String descExer,
          @Size(max = 50) List<@Valid Step> processing,
          Visibility visibility) {

     public record Step(
               @Size(max = 500) String imageProcess,
               @NotBlank @Size(max = 2000) String descProcess) {
     }
}
