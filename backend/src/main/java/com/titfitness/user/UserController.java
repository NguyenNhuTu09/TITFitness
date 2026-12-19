package com.titfitness.user;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.titfitness.auth.AuthService;
import com.titfitness.auth.dto.TokenResponse;
import com.titfitness.common.security.CurrentUser;
import com.titfitness.common.web.PageParams;
import com.titfitness.common.web.PageResponse;
import com.titfitness.user.body.BodyService;
import com.titfitness.user.body.dto.BodyLogRequest;
import com.titfitness.user.body.dto.BodyLogResponse;
import com.titfitness.user.body.dto.BodyProfileRequest;
import com.titfitness.user.body.dto.BodyProfileResponse;
import com.titfitness.user.body.dto.EnergyResponse;
import com.titfitness.user.dto.PasswordChangeRequest;
import com.titfitness.user.dto.ProfileUpdateRequest;
import com.titfitness.user.dto.PublicUserResponse;
import com.titfitness.user.dto.UserResponse;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
public class UserController {

     private final UserService userService;
     private final AuthService authService;
     private final BodyService bodyService;

     /** Admin only (see SecurityConfig). */
     @GetMapping
     public PageResponse<UserResponse> find(
               @RequestParam(required = false) @Size(max = 100) String q,
               @RequestParam(defaultValue = "0") int page,
               @RequestParam(defaultValue = PageParams.DEFAULT_SIZE) int size) {
          return PageResponse.from(userService.find(q, PageParams.of(page, size)),
                    users -> users.stream().map(UserResponse::from).toList());
     }

     @GetMapping("/me")
     public UserResponse me(@AuthenticationPrincipal Jwt jwt) {
          return UserResponse.from(userService.getById(CurrentUser.from(jwt).id()));
     }

     /** Changes only the fields sent; email, password and role cannot be changed here. */
     @PatchMapping("/me")
     public UserResponse updateMe(@Valid @RequestBody ProfileUpdateRequest request, @AuthenticationPrincipal Jwt jwt) {
          return UserResponse.from(userService.updateProfile(CurrentUser.from(jwt).id(), request));
     }

     /** Ends every session of the user and answers a new token pair for this one. */
     @PutMapping("/me/password")
     public TokenResponse changePassword(@Valid @RequestBody PasswordChangeRequest request,
               @AuthenticationPrincipal Jwt jwt) {
          return authService.changePassword(CurrentUser.from(jwt).id(), request.currentPassword(),
                    request.newPassword());
     }

     @GetMapping("/me/body")
     public BodyProfileResponse body(@AuthenticationPrincipal Jwt jwt) {
          return bodyService.getProfile(CurrentUser.from(jwt).id());
     }

     /** Replaces height, weight, activity level, goal and own calorie target. */
     @PutMapping("/me/body")
     public BodyProfileResponse updateBody(@Valid @RequestBody BodyProfileRequest request,
               @AuthenticationPrincipal Jwt jwt) {
          return bodyService.updateProfile(CurrentUser.from(jwt).id(), request);
     }

     /** BMR, TDEE and a suggested daily calorie target, or the profile fields still missing to compute them. */
     @GetMapping("/me/energy")
     public EnergyResponse energy(@AuthenticationPrincipal Jwt jwt) {
          return bodyService.energy(CurrentUser.from(jwt).id());
     }

     /** Weight entries, oldest first; defaults to the last 90 days. */
     @GetMapping("/me/body-logs")
     public List<BodyLogResponse> bodyLogs(
               @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
               @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
               @AuthenticationPrincipal Jwt jwt) {
          return bodyService.logs(CurrentUser.from(jwt).id(), from, to);
     }

     /** One entry per day: logging a day again replaces it. */
     @PostMapping("/me/body-logs")
     public BodyLogResponse logWeight(@Valid @RequestBody BodyLogRequest request, @AuthenticationPrincipal Jwt jwt) {
          return bodyService.log(CurrentUser.from(jwt).id(), request);
     }

     @DeleteMapping("/me/body-logs/{logId}")
     @ResponseStatus(HttpStatus.NO_CONTENT)
     public void deleteLog(@PathVariable String logId, @AuthenticationPrincipal Jwt jwt) {
          bodyService.deleteLog(CurrentUser.from(jwt).id(), logId);
     }

     @GetMapping("/{id}")
     public PublicUserResponse findById(@PathVariable String id) {
          return PublicUserResponse.from(userService.getById(id));
     }
}
