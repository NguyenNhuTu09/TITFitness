package com.titfitness.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import lombok.RequiredArgsConstructor;

/**
 * Hashes passwords with BCrypt and still accepts the unsalted MD5 hashes written by the old
 * version of the app, so existing users can log in. {@link AuthService} re-hashes such a
 * password with BCrypt right after a successful login, so MD5 hashes disappear over time
 * without forcing anyone to reset their password.
 */
@Component
@RequiredArgsConstructor
public class PasswordService {

     private static final HexFormat UPPER_HEX = HexFormat.of().withUpperCase();

     private final PasswordEncoder passwordEncoder;

     public String hash(String rawPassword) {
          return passwordEncoder.encode(rawPassword);
     }

     public boolean matches(String rawPassword, String storedHash) {
          if (rawPassword == null || storedHash == null) {
               return false;
          }
          if (isLegacyMd5(storedHash)) {
               byte[] expected = storedHash.getBytes(StandardCharsets.US_ASCII);
               byte[] actual = legacyMd5(rawPassword).getBytes(StandardCharsets.US_ASCII);
               return MessageDigest.isEqual(expected, actual); // constant-time comparison
          }
          return passwordEncoder.matches(rawPassword, storedHash);
     }

     public boolean needsUpgrade(String storedHash) {
          return storedHash != null && isLegacyMd5(storedHash);
     }

     /** The old app stored MD5 as 32 upper-case hex characters, with no salt and no prefix. */
     static boolean isLegacyMd5(String storedHash) {
          return storedHash.length() == 32
                    && storedHash.chars().allMatch(c -> (c >= '0' && c <= '9') || (c >= 'A' && c <= 'F'));
     }

     /**
      * The old code used {@code String.getBytes()} (platform charset). UTF-8 gives the same bytes for
      * ASCII passwords; a legacy account with non-ASCII characters may need a password reset.
      */
     static String legacyMd5(String rawPassword) {
          try {
               MessageDigest md5 = MessageDigest.getInstance("MD5");
               return UPPER_HEX.formatHex(md5.digest(rawPassword.getBytes(StandardCharsets.UTF_8)));
          } catch (NoSuchAlgorithmException e) {
               throw new IllegalStateException("MD5 is not available", e);
          }
     }
}
