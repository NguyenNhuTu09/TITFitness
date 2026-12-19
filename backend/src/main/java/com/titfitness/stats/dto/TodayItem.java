package com.titfitness.stats.dto;

import com.titfitness.plan.dto.PlanItemResponse;

/** An item planned for today, with the ids needed to tick it through the plan API. */
public record TodayItem(String planId, String planName, String dayId, PlanItemResponse item) {
}
