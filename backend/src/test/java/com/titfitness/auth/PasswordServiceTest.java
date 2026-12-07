package com.titfitness.auth;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

class PasswordServiceTest {

     private final PasswordService passwordService = new PasswordService(new BCryptPasswordEncoder(4));

     @Test
     void hashesNewPasswordsWithBcrypt() {
          String hash = passwordService.hash("correct horse");

          assertThat(hash).startsWith("$2");
          assertThat(passwordService.matches("correct horse", hash)).isTrue();
          assertThat(passwordService.matches("wrong", hash)).isFalse();
          assertThat(passwordService.needsUpgrade(hash)).isFalse();
     }

     @Test
     void acceptsLegacyMd5HashesAndFlagsThemForUpgrade() {
          // MD5("password") in the upper-case hex format the old app stored.
          String legacyHash = "5F4DCC3B5AA765D61D8327DEB882CF99";

          assertThat(passwordService.matches("password", legacyHash)).isTrue();
          assertThat(passwordService.matches("Password", legacyHash)).isFalse();
          assertThat(passwordService.needsUpgrade(legacyHash)).isTrue();
     }

     @Test
     void rejectsMissingValues() {
          assertThat(passwordService.matches(null, "5F4DCC3B5AA765D61D8327DEB882CF99")).isFalse();
          assertThat(passwordService.matches("password", null)).isFalse();
     }
}
