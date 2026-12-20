package com.titfitness.food.dto;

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
 * Body for creating or replacing a food. The author is taken from the access token, never from here.
 *
 * @param visibility when missing: the author's default on create, unchanged on update
 */
public record FoodRequest(
          @NotBlank @Size(max = 150) String nameFood,
          @NotBlank @Size(max = 50) String typeFood,
          @Size(max = 500) String imageFood,
          @Size(max = 255) String support,
          @NotNull @Positive @Max(100) Integer ration,
          @NotNull @PositiveOrZero @Max(10_000) Integer calo,
          @NotBlank @Size(max = 1000) String mainMaterial,
          @Size(max = 1000) String auxiliaryMaterials,
          @Size(max = 1000) String additives,
          @Size(max = 100) String cookingMethod,
          @Size(max = 5000) String descFood,
          @Size(max = 100) String country,
          @Size(max = 50) List<@Valid PreparationStep> preparationMethods,
          Visibility visibility) {

     public record PreparationStep(
               @Size(max = 500) String imageCook,
               @NotBlank @Size(max = 2000) String descCook) {
     }
}
