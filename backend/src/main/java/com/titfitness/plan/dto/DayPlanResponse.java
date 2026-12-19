package com.titfitness.plan.dto;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;

import com.titfitness.plan.DayPlan;
import com.titfitness.plan.PlanItem;

/**
 * A day with its items and calorie totals (kcal):
 * <ul>
 *   <li>{@code caloIn} / {@code caloOut}: what actually happened = done meals / workouts + the extras typed in;</li>
 *   <li>{@code plannedCaloIn} / {@code plannedCaloOut}: all meals / workouts not skipped, done or not, + the extras;</li>
 *   <li>{@code itemCount}: items not skipped; {@code skippedCount}: items marked "bỏ qua".</li>
 * </ul>
 * Items are ordered by time (items without a time last), then by the order they were added.
 */
public record DayPlanResponse(
          String id,
          String planId,
          String dayName,
          LocalDate date,
          String note,
          List<PlanItemResponse> items,
          int extraCaloIn,
          int extraCaloOut,
          int caloIn,
          int caloOut,
          int plannedCaloIn,
          int plannedCaloOut,
          int itemCount,
          int doneCount,
          int skippedCount) {

     private static final Comparator<PlanItem> BY_TIME = Comparator.comparing(PlanItem::getTime,
               Comparator.nullsLast(Comparator.naturalOrder()));

     public static DayPlanResponse from(DayPlan day) {
          List<PlanItem> items = day.getItems() == null ? List.of() : day.getItems();
          int extraIn = orZero(day.getExtraCaloIn());
          int extraOut = orZero(day.getExtraCaloOut());
          return new DayPlanResponse(day.getId(), day.getPlanId(), day.getDayName(), day.getDate(), day.getNote(),
                    items.stream().sorted(BY_TIME).map(PlanItemResponse::from).toList(),
                    extraIn,
                    extraOut,
                    extraIn + sum(items, PlanItem.Kind.MEAL, true),
                    extraOut + sum(items, PlanItem.Kind.WORKOUT, true),
                    extraIn + sum(items, PlanItem.Kind.MEAL, false),
                    extraOut + sum(items, PlanItem.Kind.WORKOUT, false),
                    (int) items.stream().filter(PlanItem::isPlanned).count(),
                    (int) items.stream().filter(PlanItem::isDone).count(),
                    (int) items.stream().filter(PlanItem::isSkipped).count());
     }

     private static int sum(List<PlanItem> items, PlanItem.Kind kind, boolean doneOnly) {
          return items.stream()
                    .filter(item -> item.getKind() == kind && (doneOnly ? item.isDone() : item.isPlanned()))
                    .mapToInt(item -> orZero(item.getCalories()))
                    .sum();
     }

     private static int orZero(Integer value) {
          return value == null ? 0 : value;
     }
}
