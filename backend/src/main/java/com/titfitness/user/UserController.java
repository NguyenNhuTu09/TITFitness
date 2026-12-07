package com.titfitness.user;

import java.util.List;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.titfitness.common.security.CurrentUser;
import com.titfitness.user.dto.PublicUserResponse;
import com.titfitness.user.dto.UserResponse;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
public class UserController {

     private final UserService userService;

     /** Admin only (see SecurityConfig). */
     @GetMapping
     public List<UserResponse> findAll() {
          return userService.findAll().stream().map(UserResponse::from).toList();
     }

     @GetMapping("/me")
     public UserResponse me(@AuthenticationPrincipal Jwt jwt) {
          return UserResponse.from(userService.getById(CurrentUser.from(jwt).id()));
     }

     @GetMapping("/{id}")
     public PublicUserResponse findById(@PathVariable String id) {
          return PublicUserResponse.from(userService.getById(id));
     }
}
