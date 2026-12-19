package com.titfitness.stats;

import java.time.LocalDate;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.titfitness.common.security.CurrentUser;
import com.titfitness.stats.dto.RangeStats;
import com.titfitness.stats.dto.TodayStats;

import lombok.RequiredArgsConstructor;

/** The signed-in user's statistics, computed from their plans and weight logs. */
@RestController
@RequestMapping("/api/v1/users/me/stats")
@RequiredArgsConstructor
public class StatsController {

     private final StatsService statsService;

     /** Today's calories, items still to do, the next item, the calorie target and the streak. */
     @GetMapping("/today")
     public TodayStats today(@AuthenticationPrincipal Jwt jwt) {
          return statsService.today(CurrentUser.from(jwt).id());
     }

     /** One entry per day plus a summary; defaults to the last 7 days, at most 366 days. */
     @GetMapping
     public RangeStats range(
               @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
               @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
               @AuthenticationPrincipal Jwt jwt) {
          return statsService.range(CurrentUser.from(jwt).id(), from, to);
     }
}
