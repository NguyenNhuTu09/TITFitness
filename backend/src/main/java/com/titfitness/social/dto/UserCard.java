package com.titfitness.social.dto;

/**
 * A user in a list (followers, following, suggestions).
 *
 * @param followState the viewer's follow of this user
 * @param followsYou  this user follows the viewer (ACTIVE only)
 */
public record UserCard(
          String id,
          String userName,
          String lastFirstName,
          String avatar,
          String bio,
          long followerCount,
          FollowState followState,
          boolean followsYou) {
}
