package com.titfitness.user.dto;

import com.titfitness.user.User;

/** What anyone may see about a user, e.g. the author shown next to a recipe. */
public record PublicUserResponse(String id, String userName, String lastFirstName, String avatar) {

     public static PublicUserResponse from(User user) {
          return new PublicUserResponse(user.getId(), user.getUserName(), user.getLastFirstName(), user.getAvatar());
     }
}
