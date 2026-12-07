package com.titfitness.exercise.dto;

import java.time.Instant;
import java.util.List;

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
          Instant createdAt,
          Instant updatedAt) {

     public static ExerciseResponse from(Exercise exercise, PublicUserResponse author) {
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
                    exercise.getLikes() == null ? 0 : exercise.getLikes().size(),
                    exercise.getCreatedAt(),
                    exercise.getUpdatedAt());
     }
}
