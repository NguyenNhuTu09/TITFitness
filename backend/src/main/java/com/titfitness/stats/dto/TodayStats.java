package com.titfitness.stats.dto;

import java.time.LocalDate;
import java.util.List;

import com.titfitness.user.body.dto.EnergyResponse;

/**
 * Everything the dashboard shows for today.
 *
 * @param remainingCalories target − caloIn + caloOut; null while the energy target can't be computed
 * @param items             today's items from every plan, by time (untimed last)
 * @param next              the next item still to do: the first undone one at or after now, else the first undone
 * @param weightKg          latest logged weight
 */
public record TodayStats(
          LocalDate date,
          DailyStats stats,
          EnergyResponse energy,
          Integer remainingCalories,
          List<TodayItem> items,
          TodayItem next,
          Streak streak,
          Double weightKg,
          boolean weightLoggedToday) {
}
