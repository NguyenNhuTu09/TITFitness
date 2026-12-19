package com.titfitness.stats.dto;

import java.time.LocalDate;
import java.util.List;

/**
 * Stats for a range of days (both ends inclusive).
 *
 * @param target  current daily calorie target, or null while it can't be computed
 * @param days    one entry for every date in the range, empty days included, oldest first
 */
public record RangeStats(LocalDate from, LocalDate to, Integer target, List<DailyStats> days, Summary summary) {

     /**
      * @param completionRate  done items / planned items in %, 0 when nothing was planned
      * @param avgCaloIn       average caloIn over days with any intake, null when there are none
      * @param avgCaloOut      average caloOut over days with any burn, null when there are none
      * @param daysOnTarget    days with intake within ±10 % of the target
      * @param weightChangeKg  last − first weight logged in the range, null with fewer than two logs
      */
     public record Summary(
               int activeDays,
               int itemCount,
               int doneCount,
               int completionRate,
               int workoutsDone,
               int workoutMinutes,
               int totalCaloIn,
               int totalCaloOut,
               Integer avgCaloIn,
               Integer avgCaloOut,
               int daysOnTarget,
               Double startWeightKg,
               Double endWeightKg,
               Double weightChangeKg) {
     }
}
