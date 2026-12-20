package com.titfitness.social.dto;

import com.titfitness.social.follow.Follow;
import com.titfitness.social.follow.FollowStatus;

/** The viewer's follow of another user, as clients see it. */
public enum FollowState {
     NONE,
     PENDING,
     FOLLOWING;

     public static FollowState of(Follow follow) {
          if (follow == null) {
               return NONE;
          }
          return follow.getStatus() == FollowStatus.ACTIVE ? FOLLOWING : PENDING;
     }
}
