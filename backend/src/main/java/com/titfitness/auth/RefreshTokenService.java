package com.titfitness.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;

import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Service;

import com.titfitness.common.security.JwtProperties;

import lombok.RequiredArgsConstructor;

/**
 * Opaque refresh tokens with rotation: each refresh revokes the presented token and issues a new
 * one. Revoking is a single atomic {@code findAndModify}, so two concurrent refreshes with the same
 * token cannot both succeed.
 */
@Service
@RequiredArgsConstructor
public class RefreshTokenService {

     private static final SecureRandom RANDOM = new SecureRandom();

     private final RefreshTokenRepository refreshTokenRepository;
     private final MongoTemplate mongoTemplate;
     private final JwtProperties jwtProperties;

     public record Rotation(String userId, String refreshToken) {
     }

     /** Starts a new token family, e.g. after login or registration. */
     public String issue(String userId) {
          return issue(userId, UUID.randomUUID().toString());
     }

     public Rotation rotate(String rawToken) {
          String tokenHash = sha256(rawToken);
          Instant now = Instant.now();

          RefreshToken current = mongoTemplate.findAndModify(
                    Query.query(Criteria.where("tokenHash").is(tokenHash).and("revokedAt").isNull()),
                    new Update().set("revokedAt", now),
                    RefreshToken.class);

          if (current == null) {
               // Unknown token, or one that was already used: treat reuse as theft and end the whole session.
               refreshTokenRepository.findByTokenHash(tokenHash)
                         .ifPresent(reused -> revokeFamily(reused.getFamily(), now));
               throw new BadCredentialsException("Invalid refresh token");
          }
          if (current.getExpiresAt().isBefore(now)) {
               throw new BadCredentialsException("Refresh token expired");
          }
          return new Rotation(current.getUserId(), issue(current.getUserId(), current.getFamily()));
     }

     /** Logout: ends the session this token belongs to. Unknown tokens are ignored. */
     public void revoke(String rawToken) {
          refreshTokenRepository.findByTokenHash(sha256(rawToken))
                    .ifPresent(token -> revokeFamily(token.getFamily(), Instant.now()));
     }

     /** Ends every session of the user, e.g. after a password change. */
     public void revokeAll(String userId) {
          mongoTemplate.updateMulti(
                    Query.query(Criteria.where("userId").is(userId).and("revokedAt").isNull()),
                    new Update().set("revokedAt", Instant.now()),
                    RefreshToken.class);
     }

     private String issue(String userId, String family) {
          byte[] bytes = new byte[32];
          RANDOM.nextBytes(bytes);
          String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

          Instant now = Instant.now();
          RefreshToken token = new RefreshToken();
          token.setUserId(userId);
          token.setFamily(family);
          token.setTokenHash(sha256(rawToken));
          token.setCreatedAt(now);
          token.setExpiresAt(now.plus(jwtProperties.refreshTokenTtl()));
          refreshTokenRepository.save(token);
          return rawToken;
     }

     private void revokeFamily(String family, Instant now) {
          mongoTemplate.updateMulti(
                    Query.query(Criteria.where("family").is(family).and("revokedAt").isNull()),
                    new Update().set("revokedAt", now),
                    RefreshToken.class);
     }

     static String sha256(String value) {
          try {
               MessageDigest digest = MessageDigest.getInstance("SHA-256");
               return HexFormat.of().formatHex(digest.digest(value.getBytes(StandardCharsets.UTF_8)));
          } catch (NoSuchAlgorithmException e) {
               throw new IllegalStateException("SHA-256 is not available", e);
          }
     }
}
