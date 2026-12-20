package com.titfitness.plan.dto;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;

import org.junit.jupiter.api.Test;

class PlanRequestTest {

     private static final LocalDate START = LocalDate.of(2026, 1, 1);

     @Test
     void singleDayPlanIsValid() {
          assertThat(new PlanRequest("Plan", START, START, null, null).isDateRangeValid()).isTrue();
     }

     @Test
     void endBeforeStartIsInvalid() {
          assertThat(new PlanRequest("Plan", START, START.minusDays(1), null, null).isDateRangeValid()).isFalse();
     }

     @Test
     void rangeIsCappedAt366Days() {
          assertThat(new PlanRequest("Plan", START, START.plusDays(365), null, null).isDateRangeValid()).isTrue();
          assertThat(new PlanRequest("Plan", START, START.plusDays(366), null, null).isDateRangeValid()).isFalse();
     }
}
