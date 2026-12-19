package com.titfitness.stats.dto;

import java.time.LocalDate;

/**
 * One calendar day across all of a user's plans.
 *
 * @param caloIn         calories eaten: done meals plus extra calories typed for the day
 * @param caloOut        calories burned: done workouts plus extra calories
 * @param net            caloIn − caloOut
 * @param plannedCaloIn  calories of every planned meal (done or not) plus extras
 * @param plannedCaloOut calories of every planned workout plus extras
 * @param active         at least one item was ticked done; active days make the streak
 * @param weightKg       weight logged that day, if any
 */
public record DailyStats(
          LocalDate date,
          int caloIn,
          int caloOut,
          int net,
          int plannedCaloIn,
          int plannedCaloOut,
          int itemCount,
          int doneCount,
          int mealsDone,
          int workoutsDone,
          int workoutMinutes,
          boolean active,
          Double weightKg) {
}
