package com.titfitness.plan;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.titfitness.common.security.CurrentUser;
import com.titfitness.common.web.PageParams;
import com.titfitness.common.web.PageResponse;
import com.titfitness.plan.dto.PlanResponse;

import lombok.RequiredArgsConstructor;

/** Plans on a user's profile. */
@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
public class UserPlansController {

     private final PlanService planService;

     /** Plans of the user that the caller may see, newest first. */
     @GetMapping("/{id}/plans")
     public PageResponse<PlanResponse> plans(@PathVariable String id,
               @RequestParam(defaultValue = "0") int page,
               @RequestParam(defaultValue = PageParams.DEFAULT_SIZE) int size,
               @AuthenticationPrincipal Jwt jwt) {
          String viewerId = CurrentUser.from(jwt).id();
          return planService.findByUser(viewerId, "me".equals(id) ? viewerId : id, PageParams.of(page, size));
     }
}
