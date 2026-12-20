package com.titfitness.social.dto;

import java.time.Instant;

import com.titfitness.user.body.Goal;

/**
 * A user's profile as the viewer may see it.
 *
 * @param canView what the viewer may open; the client shows a locked state for the rest
 * @param body    only when {@code canView.body}
 */
public record ProfileResponse(
          String id,
          String userName,
          String lastFirstName,
          String avatar,
          String bio,
          boolean privateAccount,
          Counts counts,
          Relationship relationship,
          CanView canView,
          Body body,
          Instant createdAt) {

     /** foods / exercises / plans count only what the viewer may see. */
     public record Counts(long followers, long following, long foods, long exercises, long plans, long likesReceived) {
     }

     /** @param blocked the viewer blocked this user */
     public record Relationship(boolean self, FollowState followState, boolean followsYou, boolean blocked) {
     }

     public record CanView(boolean foods, boolean exercises, boolean plans, boolean followLists, boolean body) {
     }

     public record Body(Goal goal, Integer heightCm, Double weightKg) {
     }
}
