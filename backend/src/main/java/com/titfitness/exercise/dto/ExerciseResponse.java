package com.titfitness.exercise.dto;

import java.time.Instant;
import java.util.List;

import com.titfitness.common.visibility.Visibility;
import com.titfitness.exercise.Exercise;
import com.titfitness.user.dto.PublicUserResponse;

public record ExerciseResponse(
          String id,
          PublicUserResponse author,
          String nameExer,
          String typeExer,
          String imageExer,
          String support,
          Integer ration,
          Integer calo,
          Integer time,
          String difficulty,
          String targetAudience,
          String descExer,
          List<Exercise.Processing> processing,
          int likeCount,
          int saveCount,
          boolean likedByMe,
          boolean savedByMe,
          Visibility visibility,
          Instant createdAt,
          Instant updatedAt) {

     /** @param viewerId the caller, or {@code null} when anonymous (then likedByMe and savedByMe are false) */
     public static ExerciseResponse from(Exercise exercise, PublicUserResponse author, String viewerId) {
          return new ExerciseResponse(
                    exercise.getId(),
                    author,
                    exercise.getNameExer(),
                    exercise.getTypeExer(),
                    exercise.getImageExer(),
                    exercise.getSupport(),
                    exercise.getRation(),
                    exercise.getCalo(),
                    exercise.getTime(),
                    exercise.getDifficulty(),
                    exercise.getTargetAudience(),
                    exercise.getDescExer(),
                    exercise.getProcessing() == null ? List.of() : exercise.getProcessing(),
                    exercise.likeCount(),
                    exercise.saveCount(),
                    exercise.likedBy(viewerId),
                    exercise.savedBy(viewerId),
                    exercise.getVisibility() == null ? Visibility.PUBLIC : exercise.getVisibility(),
                    exercise.getCreatedAt(),
                    exercise.getUpdatedAt());
     }
}
