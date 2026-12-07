package com.titfitness.auth;

import java.util.Locale;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Service;

import com.titfitness.auth.dto.LoginRequest;
import com.titfitness.auth.dto.RegisterRequest;
import com.titfitness.auth.dto.TokenResponse;
import com.titfitness.common.exception.ConflictException;
import com.titfitness.common.security.JwtService;
import com.titfitness.user.Role;
import com.titfitness.user.User;
import com.titfitness.user.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AuthService {

     private static final Logger log = LoggerFactory.getLogger(AuthService.class);

     /** Same message for "no such email" and "wrong password", so attackers cannot probe for accounts. */
     private static final String INVALID_CREDENTIALS = "Invalid email or password";

     private final UserRepository userRepository;
     private final PasswordService passwordService;
     private final JwtService jwtService;
     private final RefreshTokenService refreshTokenService;

     public TokenResponse register(RegisterRequest request) {
          String email = normalizeEmail(request.email());
          if (userRepository.existsByEmail(email)) {
               throw new ConflictException("Email is already registered");
          }

          User user = new User();
          user.setLastFirstName(request.lastFirstName());
          user.setEmail(email);
          user.setPassword(passwordService.hash(request.password()));
          user.setUserName(request.userName());
          user.setBirthDate(request.birthDate());
          user.setPhone(request.phone());
          user.setGender(request.gender());
          user.setAddress(request.address());
          user.setAvatar(request.avatar());
          user.setRole(Role.User); // never taken from the request
          return issueTokens(userRepository.save(user));
     }

     public TokenResponse login(LoginRequest request) {
          User user = userRepository.findByEmail(normalizeEmail(request.email()))
                    .orElseThrow(() -> new BadCredentialsException(INVALID_CREDENTIALS));

          if (!passwordService.matches(request.password(), user.getPassword())) {
               throw new BadCredentialsException(INVALID_CREDENTIALS);
          }
          if (passwordService.needsUpgrade(user.getPassword())) {
               user.setPassword(passwordService.hash(request.password()));
               userRepository.save(user);
               log.info("Upgraded legacy MD5 password hash to BCrypt for user {}", user.getId());
          }
          return issueTokens(user);
     }

     public TokenResponse refresh(String refreshToken) {
          RefreshTokenService.Rotation rotation = refreshTokenService.rotate(refreshToken);
          User user = userRepository.findById(rotation.userId())
                    .orElseThrow(() -> new BadCredentialsException("Invalid refresh token"));
          return TokenResponse.bearer(jwtService.issueAccessToken(user), rotation.refreshToken(),
                    jwtService.accessTokenTtlSeconds());
     }

     public void logout(String refreshToken) {
          refreshTokenService.revoke(refreshToken);
     }

     private TokenResponse issueTokens(User user) {
          return TokenResponse.bearer(jwtService.issueAccessToken(user), refreshTokenService.issue(user.getId()),
                    jwtService.accessTokenTtlSeconds());
     }

     static String normalizeEmail(String email) {
          return email.trim().toLowerCase(Locale.ROOT);
     }
}
