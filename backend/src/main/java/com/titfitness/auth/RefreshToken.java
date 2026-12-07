package com.titfitness.auth;

import java.time.Instant;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * A refresh token, stored only as a SHA-256 hash so a database leak does not leak usable tokens.
 * Every rotation keeps the same {@code family}; if a revoked token is used again, the whole
 * family is revoked (token theft detection).
 */
@Document(collection = "refresh_tokens")
@Getter
@Setter
@NoArgsConstructor
public class RefreshToken {

     @Id
     private String id;

     @Indexed
     private String userId;

     @Indexed(unique = true)
     private String tokenHash;

     @Indexed
     private String family;

     /** MongoDB deletes the document automatically once this time has passed (TTL index). */
     @Indexed(expireAfter = "0s")
     private Instant expiresAt;

     private Instant revokedAt;

     private Instant createdAt;
}
