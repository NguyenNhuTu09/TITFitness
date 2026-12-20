package com.titfitness.user;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Counters embedded in the user document as {@code stats}. Changed only with atomic $inc when a follow or like
 * really changes, and recomputed every night by {@code StatsReconciler} in case one ever drifts.
 */
@Getter
@Setter
@NoArgsConstructor
public class UserStats {

     private long followers;
     private long following;
     /** Likes on all foods and exercises of the user. */
     private long likesReceived;

     public static UserStats of(User user) {
          return user.getStats() == null ? new UserStats() : user.getStats();
     }
}
