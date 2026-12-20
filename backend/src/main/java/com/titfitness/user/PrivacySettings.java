package com.titfitness.user;

import com.titfitness.common.visibility.Visibility;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

/**
 * Embedded in the user document as {@code privacy}; also the body and answer of {@code /users/me/privacy}.
 * Users created before this existed have none: {@link #DEFAULTS} applies.
 *
 * @param privateAccount    follows must be accepted by the user
 * @param defaultVisibility used for content created afterwards when the request has no visibility
 */
public record PrivacySettings(
          @NotNull Boolean privateAccount,
          @NotNull @Valid DefaultVisibility defaultVisibility,
          @NotNull Boolean showFollowLists,
          @NotNull Boolean showBody) {

     /** Keeps the behaviour from before the social features: foods and exercises public, plans private. */
     public static final PrivacySettings DEFAULTS = new PrivacySettings(false,
               new DefaultVisibility(Visibility.PUBLIC, Visibility.PUBLIC, Visibility.PRIVATE), true, false);

     public static PrivacySettings of(User user) {
          return user.getPrivacy() == null ? DEFAULTS : user.getPrivacy();
     }

     public boolean isPrivate() {
          return Boolean.TRUE.equals(privateAccount);
     }

     public record DefaultVisibility(@NotNull Visibility food, @NotNull Visibility exercise, @NotNull Visibility plan) {
     }
}
