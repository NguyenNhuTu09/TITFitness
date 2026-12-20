package com.titfitness.food.dto;

import java.time.Instant;
import java.util.List;

import com.titfitness.common.visibility.Visibility;
import com.titfitness.food.Food;
import com.titfitness.user.dto.PublicUserResponse;

/**
 * @param likedByMe whether the caller liked it (false for anonymous callers); same for savedByMe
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
          boolean likedByMe,
          boolean savedByMe,
          Visibility visibility,
          Instant createdAt,
          Instant updatedAt) {

     /** @param viewerId the caller, or {@code null} when anonymous (then likedByMe and savedByMe are false) */
     public static FoodResponse from(Food food, PublicUserResponse author, String viewerId) {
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
                    food.likedBy(viewerId),
                    food.savedBy(viewerId),
                    food.getVisibility() == null ? Visibility.PUBLIC : food.getVisibility(),
                    food.getCreatedAt(),
                    food.getUpdatedAt());
     }
}
