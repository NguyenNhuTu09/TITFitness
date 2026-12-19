package com.titfitness.plan;

import java.util.List;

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
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.titfitness.common.security.CurrentUser;
import com.titfitness.plan.dto.DayPlanResponse;
import com.titfitness.plan.dto.DayPlanUpdateRequest;
import com.titfitness.plan.dto.PlanDuplicateRequest;
import com.titfitness.plan.dto.PlanItemRequest;
import com.titfitness.plan.dto.PlanItemUpdateRequest;
import com.titfitness.plan.dto.PlanUpdateRequest;
import com.titfitness.plan.dto.PlanRequest;
import com.titfitness.plan.dto.PlanResponse;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/plans")
@RequiredArgsConstructor
public class PlanController {

     private final PlanService planService;

     /** The caller's own plans, newest first. */
     @GetMapping
     public List<PlanResponse> findMine(@AuthenticationPrincipal Jwt jwt) {
          return planService.findMine(CurrentUser.from(jwt));
     }

     @GetMapping("/{id}")
     public PlanResponse findById(@PathVariable String id, @AuthenticationPrincipal Jwt jwt) {
          return planService.findById(id, CurrentUser.from(jwt));
     }

     @PostMapping
     @ResponseStatus(HttpStatus.CREATED)
     public PlanResponse create(@Valid @RequestBody PlanRequest request, @AuthenticationPrincipal Jwt jwt) {
          return planService.create(request, CurrentUser.from(jwt));
     }

     /** Rename, change the description, or mark completed / in progress. */
     @PatchMapping("/{id}")
     public PlanResponse update(@PathVariable String id, @Valid @RequestBody PlanUpdateRequest request,
               @AuthenticationPrincipal Jwt jwt) {
          return planService.update(id, request, CurrentUser.from(jwt));
     }

     /** Copies the plan, with its meals and workouts (not done), to start on another date. */
     @PostMapping("/{id}/duplicate")
     @ResponseStatus(HttpStatus.CREATED)
     public PlanResponse duplicate(@PathVariable String id, @Valid @RequestBody PlanDuplicateRequest request,
               @AuthenticationPrincipal Jwt jwt) {
          return planService.duplicate(id, request, CurrentUser.from(jwt));
     }

     @DeleteMapping("/{id}")
     @ResponseStatus(HttpStatus.NO_CONTENT)
     public void delete(@PathVariable String id, @AuthenticationPrincipal Jwt jwt) {
          planService.delete(id, CurrentUser.from(jwt));
     }

     @GetMapping("/{id}/days")
     public List<DayPlanResponse> findDays(@PathVariable String id, @AuthenticationPrincipal Jwt jwt) {
          return planService.findDays(id, CurrentUser.from(jwt));
     }

     @PutMapping("/{id}/days/{dayId}")
     public DayPlanResponse updateDay(@PathVariable String id, @PathVariable String dayId,
               @Valid @RequestBody DayPlanUpdateRequest request, @AuthenticationPrincipal Jwt jwt) {
          return planService.updateDay(id, dayId, request, CurrentUser.from(jwt));
     }

     /** Adds a meal (food) or workout (exercise); answers the updated day. */
     @PostMapping("/{id}/days/{dayId}/items")
     @ResponseStatus(HttpStatus.CREATED)
     public DayPlanResponse addItem(@PathVariable String id, @PathVariable String dayId,
               @Valid @RequestBody PlanItemRequest request, @AuthenticationPrincipal Jwt jwt) {
          return planService.addItem(id, dayId, request, CurrentUser.from(jwt));
     }

     /** Ticks an item done, changes its amount, time or note, or moves it to another day ({@code dayId}). */
     @PatchMapping("/{id}/days/{dayId}/items/{itemId}")
     public DayPlanResponse updateItem(@PathVariable String id, @PathVariable String dayId,
               @PathVariable String itemId, @Valid @RequestBody PlanItemUpdateRequest request,
               @AuthenticationPrincipal Jwt jwt) {
          return planService.updateItem(id, dayId, itemId, request, CurrentUser.from(jwt));
     }

     @DeleteMapping("/{id}/days/{dayId}/items/{itemId}")
     public DayPlanResponse deleteItem(@PathVariable String id, @PathVariable String dayId,
               @PathVariable String itemId, @AuthenticationPrincipal Jwt jwt) {
          return planService.deleteItem(id, dayId, itemId, CurrentUser.from(jwt));
     }
}
