package com.titfitness.common.security;

import java.nio.charset.StandardCharsets;
import java.time.Duration;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * JWT settings, bound from {@code app.security.jwt.*}.
 *
 * <p>The secret signs access tokens with HMAC-SHA256, so it must be at least 256 bits (32 bytes).
 * The application refuses to start with a shorter secret instead of silently issuing weak tokens.
 */
@ConfigurationProperties(prefix = "app.security.jwt")
public record JwtProperties(
          String secret,
          String issuer,
          Duration accessTokenTtl,
          Duration refreshTokenTtl) {

     private static final int MIN_SECRET_BYTES = 32;

     public JwtProperties {
          if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < MIN_SECRET_BYTES) {
               throw new IllegalStateException(
                         "app.security.jwt.secret (env JWT_SECRET) must be at least " + MIN_SECRET_BYTES + " bytes");
          }
          if (issuer == null || issuer.isBlank()) {
               issuer = "titfitness";
          }
          if (accessTokenTtl == null) {
               accessTokenTtl = Duration.ofMinutes(15);
          }
          if (refreshTokenTtl == null) {
               refreshTokenTtl = Duration.ofDays(7);
          }
     }

     public SecretKey secretKey() {
          return new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
     }
}
