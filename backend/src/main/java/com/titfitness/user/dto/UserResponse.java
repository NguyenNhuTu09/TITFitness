package com.titfitness.user.dto;

import java.time.Instant;
import java.time.LocalDate;

import com.titfitness.user.Role;
import com.titfitness.user.body.dto.BodyProfileResponse;
import com.titfitness.user.User;

/** Full profile, only returned to the user themselves (or an admin). Never contains the password hash. */
public record UserResponse(
          String id,
          String lastFirstName,
          String email,
          String userName,
          LocalDate birthDate,
          String phone,
          String gender,
          String address,
          String avatar,
          Role role,
          BodyProfileResponse body,
          String bio,
          Instant createdAt) {

     public static UserResponse from(User user) {
          return new UserResponse(
                    user.getId(),
                    user.getLastFirstName(),
                    user.getEmail(),
                    user.getUserName(),
                    user.getBirthDate(),
                    user.getPhone(),
                    user.getGender(),
                    user.getAddress(),
                    user.getAvatar(),
                    user.getRole(),
                    BodyProfileResponse.from(user.getBody()),
                    user.getBio(),
                    user.getCreatedAt());
     }
}
