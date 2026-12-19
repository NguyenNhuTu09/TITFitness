package com.titfitness.common.reaction;

/** Counts and the caller's own state after a like / save change. */
public record ReactionResponse(int likeCount, int saveCount, boolean liked, boolean saved) {

     public static ReactionResponse of(Reactable item, String userId) {
          return new ReactionResponse(item.likeCount(), item.saveCount(), item.likedBy(userId), item.savedBy(userId));
     }
}
