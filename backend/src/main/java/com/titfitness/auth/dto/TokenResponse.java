package com.titfitness.auth.dto;

/**
 * @param accessToken  short-lived JWT, sent as {@code Authorization: Bearer <accessToken>}
 * @param refreshToken long-lived opaque token, exchanged at /auth/refresh for a new pair
 * @param expiresIn    access token lifetime in seconds
 */
public record TokenResponse(String accessToken, String refreshToken, String tokenType, long expiresIn) {

     public static TokenResponse bearer(String accessToken, String refreshToken, long expiresIn) {
          return new TokenResponse(accessToken, refreshToken, "Bearer", expiresIn);
     }
}
