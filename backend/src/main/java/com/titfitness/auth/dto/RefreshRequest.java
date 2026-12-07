package com.titfitness.auth.dto;

import jakarta.validation.constraints.NotBlank;

/** Used by both /auth/refresh and /auth/logout. */
public record RefreshRequest(@NotBlank String refreshToken) {
}
