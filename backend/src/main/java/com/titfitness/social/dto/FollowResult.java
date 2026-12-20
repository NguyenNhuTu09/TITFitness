package com.titfitness.social.dto;

/** @param followerCount the other user's follower count after the change */
public record FollowResult(FollowState followState, long followerCount) {
}
