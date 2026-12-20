package com.titfitness.common.reaction;

import java.util.Set;

/** A catalog item that users can like and save (foods, exercises). The sets hold user ids. */
public interface Reactable {

     /** The author, whose likesReceived counter follows the likes. */
     String getUserId();

     Set<String> getLikes();

     Set<String> getSaves();

     default int likeCount() {
          return getLikes() == null ? 0 : getLikes().size();
     }

     default int saveCount() {
          return getSaves() == null ? 0 : getSaves().size();
     }

     default boolean likedBy(String userId) {
          return userId != null && getLikes() != null && getLikes().contains(userId);
     }

     default boolean savedBy(String userId) {
          return userId != null && getSaves() != null && getSaves().contains(userId);
     }
}
