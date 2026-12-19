package com.titfitness.stats;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.NavigableSet;
import java.util.TreeSet;

import com.titfitness.plan.DayPlan;
import com.titfitness.plan.PlanItem;
import com.titfitness.plan.dto.DayPlanResponse;
import com.titfitness.stats.dto.DailyStats;
import com.titfitness.stats.dto.RangeStats;
import com.titfitness.stats.dto.Streak;

/** Pure calculations behind the stats endpoints, kept free of I/O so they are easy to test. */
final class StatsCalculator {

     /** Intake within this share of the target counts as on target. */
     static final double ON_TARGET_TOLERANCE = 0.10;

     private StatsCalculator() {
     }

     /** Adds up the day plans of one date (a user can follow several plans at once). */
     static DailyStats daily(LocalDate date, Collection<DayPlan> days, Double weightKg) {
          int caloIn = 0;
          int caloOut = 0;
          int plannedIn = 0;
          int plannedOut = 0;
          int itemCount = 0;
          int doneCount = 0;
          int mealsDone = 0;
          int workoutsDone = 0;
          int workoutMinutes = 0;
          for (DayPlan day : days) {
               DayPlanResponse totals = DayPlanResponse.from(day);
               caloIn += totals.caloIn();
               caloOut += totals.caloOut();
               plannedIn += totals.plannedCaloIn();
               plannedOut += totals.plannedCaloOut();
               itemCount += totals.itemCount();
               doneCount += totals.doneCount();
               for (PlanItem item : day.getItems() == null ? List.<PlanItem>of() : day.getItems()) {
                    if (!item.isDone()) {
                         continue;
                    }
                    if (item.getKind() == PlanItem.Kind.MEAL) {
                         mealsDone++;
                    } else {
                         workoutsDone++;
                         workoutMinutes += item.getMinutes() == null ? 0 : item.getMinutes();
                    }
               }
          }
          return new DailyStats(date, caloIn, caloOut, caloIn - caloOut, plannedIn, plannedOut, itemCount, doneCount,
                    mealsDone, workoutsDone, workoutMinutes, doneCount > 0, weightKg);
     }

     /**
      * The current streak counts back from today; when today has nothing done yet it counts from yesterday, so the
      * streak doesn't drop to 0 every morning. The best streak is the longest run among the given days.
      */
     static Streak streak(Collection<LocalDate> activeDates, LocalDate today) {
          NavigableSet<LocalDate> active = new TreeSet<>(activeDates);
          active.removeIf(date -> date.isAfter(today));

          LocalDate cursor = active.contains(today) ? today : today.minusDays(1);
          int current = 0;
          while (active.contains(cursor)) {
               current++;
               cursor = cursor.minusDays(1);
          }

          int best = 0;
          int run = 0;
          LocalDate previous = null;
          for (LocalDate date : active) {
               run = previous != null && previous.plusDays(1).equals(date) ? run + 1 : 1;
               best = Math.max(best, run);
               previous = date;
          }
          return new Streak(current, best, active.isEmpty() ? null : active.last());
     }

     static RangeStats.Summary summary(List<DailyStats> days, Integer target) {
          int activeDays = 0;
          int itemCount = 0;
          int doneCount = 0;
          int workoutsDone = 0;
          int workoutMinutes = 0;
          int totalIn = 0;
          int totalOut = 0;
          int daysWithIntake = 0;
          int daysWithBurn = 0;
          int daysOnTarget = 0;
          List<Double> weights = new ArrayList<>();
          for (DailyStats day : days) {
               activeDays += day.active() ? 1 : 0;
               itemCount += day.itemCount();
               doneCount += day.doneCount();
               workoutsDone += day.workoutsDone();
               workoutMinutes += day.workoutMinutes();
               totalIn += day.caloIn();
               totalOut += day.caloOut();
               if (day.caloIn() > 0) {
                    daysWithIntake++;
                    if (target != null && Math.abs(day.caloIn() - target) <= target * ON_TARGET_TOLERANCE) {
                         daysOnTarget++;
                    }
               }
               daysWithBurn += day.caloOut() > 0 ? 1 : 0;
               if (day.weightKg() != null) {
                    weights.add(day.weightKg());
               }
          }
          Double start = weights.isEmpty() ? null : weights.getFirst();
          Double end = weights.isEmpty() ? null : weights.getLast();
          Double change = weights.size() < 2 ? null : Math.round((end - start) * 10) / 10.0;
          return new RangeStats.Summary(activeDays, itemCount, doneCount,
                    itemCount == 0 ? 0 : (int) Math.round(doneCount * 100.0 / itemCount),
                    workoutsDone, workoutMinutes, totalIn, totalOut,
                    daysWithIntake == 0 ? null : Math.round((float) totalIn / daysWithIntake),
                    daysWithBurn == 0 ? null : Math.round((float) totalOut / daysWithBurn),
                    daysOnTarget, start, end, change);
     }
}
