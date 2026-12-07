package com.titfitness.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
          @NotBlank @Size(max = 100) String lastFirstName,
          @NotBlank @Email @Size(max = 254) String email,
          // BCrypt only uses the first 72 bytes of a password.
          @NotBlank @Size(min = 8, max = 72) String password,
          @NotBlank @Size(max = 50) String userName,
          @Pattern(regexp = "\\d{4}-\\d{2}-\\d{2}", message = "must be in the format yyyy-MM-dd") String date,
          @Pattern(regexp = "^\\+?[0-9 ]{8,15}$", message = "must be a valid phone number") String phone,
          @Size(max = 20) String gender,
          @Size(max = 255) String address,
          @Size(max = 500) String avatar) {
}
