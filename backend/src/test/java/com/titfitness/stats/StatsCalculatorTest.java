package com.titfitness.stats;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.titfitness.plan.DayPlan;
import com.titfitness.plan.PlanItem;
import com.titfitness.stats.dto.DailyStats;
import com.titfitness.stats.dto.RangeStats;
import com.titfitness.stats.dto.Streak;

class StatsCalculatorTest {

     private static final LocalDate TODAY = LocalDate.of(2027, 3, 10);

     @Test
     void dailyAddsUpEveryPlanOfTheDate() {
          DayPlan first = day(100, 0, meal(500, true), meal(700, false), workout(300, 30, true));
          DayPlan second = day(0, 50, meal(400, true), workout(200, 20, false));

          DailyStats stats = StatsCalculator.daily(TODAY, List.of(first, second), 70.5);

          assertThat(stats.caloIn()).isEqualTo(100 + 500 + 400);
          assertThat(stats.caloOut()).isEqualTo(300 + 50);
          assertThat(stats.net()).isEqualTo(1000 - 350);
          assertThat(stats.plannedCaloIn()).isEqualTo(100 + 500 + 700 + 400);
          assertThat(stats.plannedCaloOut()).isEqualTo(300 + 50 + 200);
          assertThat(stats.itemCount()).isEqualTo(5);
          assertThat(stats.doneCount()).isEqualTo(3);
          assertThat(stats.mealsDone()).isEqualTo(2);
          assertThat(stats.workoutsDone()).isEqualTo(1);
          assertThat(stats.workoutMinutes()).isEqualTo(30);
          assertThat(stats.active()).isTrue();
          assertThat(stats.weightKg()).isEqualTo(70.5);
     }

     @Test
     void aDayWithOnlyExtraCaloriesIsNotActive() {
          DailyStats stats = StatsCalculator.daily(TODAY, List.of(day(300, 0, meal(500, false))), null);

          assertThat(stats.caloIn()).isEqualTo(300);
          assertThat(stats.active()).isFalse();
          assertThat(StatsCalculator.daily(TODAY, List.of(), null).itemCount()).isZero();
     }

     @Test
     void streakCountsBackFromTodayOrYesterday() {
          List<LocalDate> run = List.of(TODAY.minusDays(3), TODAY.minusDays(2), TODAY.minusDays(1));

          assertThat(StatsCalculator.streak(run, TODAY)).isEqualTo(new Streak(3, 3, TODAY.minusDays(1)));
          assertThat(StatsCalculator.streak(concat(run, TODAY), TODAY).current()).isEqualTo(4);
          assertThat(StatsCalculator.streak(List.of(TODAY.minusDays(2)), TODAY).current()).isZero();
          assertThat(StatsCalculator.streak(List.of(), TODAY)).isEqualTo(new Streak(0, 0, null));
     }

     @Test
     void bestStreakIsTheLongestRunAndIgnoresFutureDays() {
          List<LocalDate> dates = List.of(
                    TODAY.minusDays(20), TODAY.minusDays(19), TODAY.minusDays(18), TODAY.minusDays(17),
                    TODAY.minusDays(5), TODAY.minusDays(5), // duplicates count once
                    TODAY, TODAY.plusDays(1), TODAY.plusDays(2));

          Streak streak = StatsCalculator.streak(dates, TODAY);

          assertThat(streak.best()).isEqualTo(4);
          assertThat(streak.current()).isEqualTo(1);
          assertThat(streak.lastActiveDate()).isEqualTo(TODAY);
     }

     @Test
     void summaryAveragesOverDaysWithDataAndCountsDaysOnTarget() {
          List<DailyStats> days = List.of(
                    stats(TODAY.minusDays(2), 1950, 300, 4, 4, 71.0),
                    stats(TODAY.minusDays(1), 0, 0, 3, 0, null),
                    stats(TODAY, 2500, 0, 4, 2, 70.4));

          RangeStats.Summary summary = StatsCalculator.summary(days, 2000);

          assertThat(summary.activeDays()).isEqualTo(2);
          assertThat(summary.itemCount()).isEqualTo(11);
          assertThat(summary.doneCount()).isEqualTo(6);
          assertThat(summary.completionRate()).isEqualTo(55);
          assertThat(summary.totalCaloIn()).isEqualTo(4450);
          assertThat(summary.avgCaloIn()).isEqualTo(2225);
          assertThat(summary.avgCaloOut()).isEqualTo(300);
          assertThat(summary.daysOnTarget()).isEqualTo(1);
          assertThat(summary.startWeightKg()).isEqualTo(71.0);
          assertThat(summary.endWeightKg()).isEqualTo(70.4);
          assertThat(summary.weightChangeKg()).isEqualTo(-0.6);
     }

     @Test
     void summaryOfAnEmptyRangeHasNoAverages() {
          RangeStats.Summary summary = StatsCalculator.summary(List.of(stats(TODAY, 0, 0, 0, 0, 70.0)), null);

          assertThat(summary.completionRate()).isZero();
          assertThat(summary.avgCaloIn()).isNull();
          assertThat(summary.avgCaloOut()).isNull();
          assertThat(summary.daysOnTarget()).isZero();
          assertThat(summary.weightChangeKg()).isNull();
     }

     private static DailyStats stats(LocalDate date, int in, int out, int items, int done, Double weight) {
          return new DailyStats(date, in, out, in - out, in, out, items, done, done, 0, 0, done > 0, weight);
     }

     private static DayPlan day(int extraIn, int extraOut, PlanItem... items) {
          DayPlan day = new DayPlan();
          day.setDate(TODAY);
          day.setExtraCaloIn(extraIn);
          day.setExtraCaloOut(extraOut);
          day.setItems(new java.util.ArrayList<>(List.of(items)));
          return day;
     }

     private static PlanItem meal(int calories, boolean done) {
          PlanItem item = new PlanItem();
          item.setKind(PlanItem.Kind.MEAL);
          item.setCalories(calories);
          item.setDone(done);
          return item;
     }

     private static PlanItem workout(int calories, int minutes, boolean done) {
          PlanItem item = meal(calories, done);
          item.setKind(PlanItem.Kind.WORKOUT);
          item.setMinutes(minutes);
          return item;
     }

     private static List<LocalDate> concat(List<LocalDate> dates, LocalDate date) {
          List<LocalDate> all = new java.util.ArrayList<>(dates);
          all.add(date);
          return all;
     }
}
