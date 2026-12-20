package com.titfitness.user;

import java.time.Instant;
import java.time.LocalDate;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import com.titfitness.user.body.BodyProfile;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Document(collection = "users")
@Getter
@Setter
@NoArgsConstructor
public class User {

     @Id
     private String id;

     private String lastFirstName;

     /** Always stored trimmed and lower-case; see {@code AuthService#normalizeEmail}. */
     @Indexed(unique = true)
     private String email;

     /** BCrypt hash. Legacy accounts may still hold an MD5 hash until their next login. */
     private String password;

     private String userName;
     private LocalDate birthDate;
     private String phone;
     private String gender;
     private String address;
     private String avatar;
     private Role role = Role.User;

     /** Height, weight, activity and goal; {@code null} until the user fills them in. */
     private BodyProfile body;

     /** Short text on the public profile, at most 160 characters. */
     private String bio;

     /** {@code null} for accounts created before privacy settings existed: see {@link PrivacySettings#of}. */
     private PrivacySettings privacy;

     /** Follower / following / likes counters; {@code null} until the first change. */
     private UserStats stats;

     @CreatedDate
     private Instant createdAt;

     @LastModifiedDate
     private Instant updatedAt;
}
