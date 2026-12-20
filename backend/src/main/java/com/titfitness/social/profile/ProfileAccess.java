package com.titfitness.social.profile;

import com.titfitness.social.follow.Follow;
import com.titfitness.social.follow.FollowStatus;
import com.titfitness.user.PrivacySettings;
import com.titfitness.user.User;

/**
 * What a viewer may open on a user's profile. A private account shows its content and lists only to its
 * followers; the follow lists and body data can also be hidden by the owner's privacy settings.
 *
 * @param content the viewer may list the user's foods, exercises and plans (each item still has its own visibility)
 */
public record ProfileAccess(boolean self, boolean following, boolean content, boolean followLists, boolean body) {

     /**
      * @param viewerId  the caller, or {@code null} when anonymous
      * @param follow    the viewer's follow of the owner, or {@code null}
      */
     public static ProfileAccess of(String viewerId, User owner, Follow follow) {
          boolean self = owner.getId().equals(viewerId);
          boolean following = follow != null && follow.getStatus() == FollowStatus.ACTIVE;
          if (self) {
               return new ProfileAccess(true, false, true, true, true);
          }
          PrivacySettings privacy = PrivacySettings.of(owner);
          boolean content = !privacy.isPrivate() || following;
          return new ProfileAccess(false, following, content,
                    content && Boolean.TRUE.equals(privacy.showFollowLists()),
                    content && Boolean.TRUE.equals(privacy.showBody()));
     }
}
