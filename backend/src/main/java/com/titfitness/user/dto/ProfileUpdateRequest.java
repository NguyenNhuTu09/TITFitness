package com.titfitness.user.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Partial update of the caller's profile: only the fields present (not null) are changed. Email, password and
 * role cannot be changed here. Send an empty string to clear phone, gender, address, avatar or bio.
 */
public record ProfileUpdateRequest(
          @Size(min = 1, max = 100) String lastFirstName,
          @Size(min = 1, max = 50) String userName,
          @Past LocalDate birthDate,
          @Pattern(regexp = "^$|^\\+?[0-9 ]{8,15}$", message = "must be a valid phone number") String phone,
          @Size(max = 20) String gender,
          @Size(max = 255) String address,
          @Size(max = 500) String avatar,
          @Size(max = 160) String bio) {
}
