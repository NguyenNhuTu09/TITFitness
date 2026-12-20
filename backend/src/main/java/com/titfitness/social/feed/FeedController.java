package com.titfitness.social.feed;

import java.util.List;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.titfitness.common.security.CurrentUser;
import com.titfitness.common.web.PageParams;
import com.titfitness.common.web.PageResponse;
import com.titfitness.plan.PlanService;
import com.titfitness.plan.dto.PlanResponse;
import com.titfitness.social.ContentType;
import com.titfitness.social.dto.FeedItem;
import com.titfitness.social.dto.UserCard;
import com.titfitness.social.profile.SuggestionService;
import com.titfitness.common.web.CursorPage;

import lombok.RequiredArgsConstructor;

/** Feed, explore and suggestions (contract phase 3). */
@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class FeedController {

     private final FeedService feedService;
     private final PlanService planService;
     private final SuggestionService suggestionService;

     /** New foods, exercises and plans from the accounts the caller follows, newest first. */
     @GetMapping("/feed")
     public CursorPage<FeedItem> feed(
               @RequestParam(required = false) String cursor,
               @RequestParam(defaultValue = "20") int size,
               @RequestParam(required = false) ContentType type,
               @AuthenticationPrincipal Jwt jwt) {
          return feedService.feed(CurrentUser.from(jwt).id(), type, cursor, size);
     }

     /** Public plans of everyone; POPULAR sorts by how often they were copied. */
     @GetMapping("/explore/plans")
     public PageResponse<PlanResponse> explorePlans(
               @RequestParam(defaultValue = "0") int page,
               @RequestParam(defaultValue = PageParams.DEFAULT_SIZE) int size,
               @RequestParam(defaultValue = "POPULAR") PlanService.ExploreSort sort,
               @AuthenticationPrincipal Jwt jwt) {
          return planService.explore(CurrentUser.from(jwt).id(), sort, PageParams.of(page, size));
     }

     /** Accounts to follow: same goal first, not followed yet, most followers. */
     @GetMapping("/users/suggestions")
     public List<UserCard> suggestions(@RequestParam(defaultValue = "5") int size, @AuthenticationPrincipal Jwt jwt) {
          return suggestionService.suggestions(CurrentUser.from(jwt).id(), size);
     }
}
