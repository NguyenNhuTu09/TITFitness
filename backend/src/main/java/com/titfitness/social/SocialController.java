package com.titfitness.social;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.titfitness.common.security.CurrentUser;
import com.titfitness.common.web.CursorPage;
import com.titfitness.social.dto.FollowResult;
import com.titfitness.social.dto.ProfileResponse;
import com.titfitness.social.dto.UserCard;
import com.titfitness.social.follow.FollowService;
import com.titfitness.social.privacy.PrivacyService;
import com.titfitness.social.profile.ProfileService;
import com.titfitness.user.PrivacySettings;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;

/** Profiles, follows and privacy settings (contract: docs/api/social-v1.yaml, phase 1). */
@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
public class SocialController {

     private final ProfileService profileService;
     private final FollowService followService;
     private final PrivacyService privacyService;

     /** Profile with counts, the relationship to the caller and what the caller may open. */
     @GetMapping("/{id}/profile")
     public ProfileResponse profile(@PathVariable String id, @AuthenticationPrincipal Jwt jwt) {
          return profileService.profile(me(jwt), resolve(id, jwt));
     }

     /** Follow (idempotent); PENDING when the account is private. */
     @PutMapping("/{id}/follow")
     public FollowResult follow(@PathVariable String id, @AuthenticationPrincipal Jwt jwt) {
          return followService.follow(me(jwt), id);
     }

     /** Unfollow, or cancel a pending request (idempotent). */
     @DeleteMapping("/{id}/follow")
     public FollowResult unfollow(@PathVariable String id, @AuthenticationPrincipal Jwt jwt) {
          return followService.unfollow(me(jwt), id);
     }

     /** Removes someone from the caller's followers. */
     @DeleteMapping("/me/followers/{id}")
     @ResponseStatus(HttpStatus.NO_CONTENT)
     public void removeFollower(@PathVariable String id, @AuthenticationPrincipal Jwt jwt) {
          followService.removeFollower(me(jwt), id);
     }

     @GetMapping("/{id}/followers")
     public CursorPage<UserCard> followers(@PathVariable String id,
               @RequestParam(required = false) String cursor,
               @RequestParam(defaultValue = "20") int size,
               @RequestParam(required = false) @Size(max = 100) String q,
               @AuthenticationPrincipal Jwt jwt) {
          return followService.followers(me(jwt), resolve(id, jwt), cursor, size, q);
     }

     @GetMapping("/{id}/following")
     public CursorPage<UserCard> following(@PathVariable String id,
               @RequestParam(required = false) String cursor,
               @RequestParam(defaultValue = "20") int size,
               @RequestParam(required = false) @Size(max = 100) String q,
               @AuthenticationPrincipal Jwt jwt) {
          return followService.following(me(jwt), resolve(id, jwt), cursor, size, q);
     }

     @GetMapping("/me/privacy")
     public PrivacySettings privacy(@AuthenticationPrincipal Jwt jwt) {
          return privacyService.get(me(jwt));
     }

     /** Replaces the settings; defaultVisibility applies to content created afterwards. */
     @PutMapping("/me/privacy")
     public PrivacySettings updatePrivacy(@Valid @RequestBody PrivacySettings settings,
               @AuthenticationPrincipal Jwt jwt) {
          return privacyService.replace(me(jwt), settings);
     }

     private static String me(Jwt jwt) {
          return CurrentUser.from(jwt).id();
     }

     /** Lets clients use "me" in place of their own id in list URLs. */
     private static String resolve(String id, Jwt jwt) {
          return "me".equals(id) ? me(jwt) : id;
     }
}
