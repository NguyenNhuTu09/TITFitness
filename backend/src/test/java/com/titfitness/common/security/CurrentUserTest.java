package com.titfitness.common.security;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.Set;

import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;

class CurrentUserTest {

     @Test
     void ownerMayModifyOwnResource() {
          CurrentUser owner = new CurrentUser("user-1", Set.of("USER"));

          assertThatCode(() -> owner.requireOwnerOrAdmin("user-1")).doesNotThrowAnyException();
     }

     @Test
     void otherUserIsDenied() {
          CurrentUser other = new CurrentUser("user-2", Set.of("USER"));

          assertThatThrownBy(() -> other.requireOwnerOrAdmin("user-1")).isInstanceOf(AccessDeniedException.class);
     }

     @Test
     void adminMayModifyAnyResource() {
          CurrentUser admin = new CurrentUser("admin-1", Set.of("ADMIN"));

          assertThatCode(() -> admin.requireOwnerOrAdmin("user-1")).doesNotThrowAnyException();
     }
}
