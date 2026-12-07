package com.titfitness.food.dto;

import java.time.Instant;
import java.util.List;

import com.titfitness.food.Food;
import com.titfitness.user.dto.PublicUserResponse;

/**
 * @param author the author's public profile, loaded in one batch query for a whole list
 *               (no extra request per food); {@code null} if the account no longer exists
 */
public record FoodResponse(
          String id,
          PublicUserResponse author,
          String nameFood,
          String typeFood,
          String imageFood,
          String support,
          Integer ration,
          Integer calo,
          String mainMaterial,
          String auxiliaryMaterials,
          String additives,
          String cookingMethod,
          String descFood,
          String country,
          List<Food.PreparationMethod> preparationMethods,
          int likeCount,
          int saveCount,
          Instant createdAt,
          Instant updatedAt) {

     public static FoodResponse from(Food food, PublicUserResponse author) {
          return new FoodResponse(
                    food.getId(),
                    author,
                    food.getNameFood(),
                    food.getTypeFood(),
                    food.getImageFood(),
                    food.getSupport(),
                    food.getRation(),
                    food.getCalo(),
                    food.getMainMaterial(),
                    food.getAuxiliaryMaterials(),
                    food.getAdditives(),
                    food.getCookingMethod(),
                    food.getDescFood(),
                    food.getCountry(),
                    food.getPreparationMethods() == null ? List.of() : food.getPreparationMethods(),
                    food.likeCount(),
                    food.saveCount(),
                    food.getCreatedAt(),
                    food.getUpdatedAt());
     }
}
