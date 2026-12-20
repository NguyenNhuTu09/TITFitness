package com.titfitness.social.dto;

import java.time.Instant;

import com.titfitness.exercise.dto.ExerciseResponse;
import com.titfitness.food.dto.FoodResponse;
import com.titfitness.plan.dto.PlanResponse;
import com.titfitness.social.ContentType;
import com.titfitness.user.dto.PublicUserResponse;

/**
 * One entry of the feed. Exactly one of {@code food}, {@code exercise}, {@code plan} is set, matching {@code type}.
 *
 * @param id the activity id, a stable key for the client
 */
public record FeedItem(
          String id,
          ContentType type,
          Instant createdAt,
          PublicUserResponse author,
          FoodResponse food,
          ExerciseResponse exercise,
          PlanResponse plan) {
}
