package com.titfitness.plan;

import java.util.UUID;

import com.titfitness.exercise.Exercise;
import com.titfitness.food.Food;
import com.titfitness.plan.dto.PlanItemRequest;

/**
 * Builds plan items from catalog entries and keeps their calories in line with the amount.
 *
 * <p>A food's {@code calo} is the total for its {@code ration} (the number of people it serves, as the create-food
 * form asks), so one serving is {@code calo / ration}. An exercise's {@code calo} is burned in {@code time} minutes.
 */
public final class PlanItemFactory {

     private PlanItemFactory() {
     }

     public static PlanItem meal(Food food, PlanItemRequest request) {
          PlanItem item = base(request);
          item.setKind(PlanItem.Kind.MEAL);
          item.setRefId(food.getId());
          item.setName(food.getNameFood());
          item.setImageUrl(food.getImageFood());
          item.setMealType(request.mealType() == null ? PlanItem.MealType.SNACK : request.mealType());
          item.setServings(request.servings() == null ? 1.0 : request.servings());
          int ration = food.getRation() == null || food.getRation() < 1 ? 1 : food.getRation();
          item.setUnitCalories(caloriesOf(food.getCalo()) / (double) ration);
          recalculate(item);
          return item;
     }

     public static PlanItem workout(Exercise exercise, PlanItemRequest request) {
          PlanItem item = base(request);
          item.setKind(PlanItem.Kind.WORKOUT);
          item.setRefId(exercise.getId());
          item.setName(exercise.getNameExer());
          item.setImageUrl(exercise.getImageExer());
          int minutes = exercise.getTime() == null || exercise.getTime() < 1 ? 1 : exercise.getTime();
          item.setMinutes(request.minutes() == null ? minutes : request.minutes());
          item.setSets(request.sets());
          item.setReps(request.reps());
          item.setUnitCalories(caloriesOf(exercise.getCalo()) / (double) minutes);
          recalculate(item);
          return item;
     }

     /** A fresh, not-done copy with a new id (used when duplicating a plan). */
     public static PlanItem copyOf(PlanItem source) {
          PlanItem copy = new PlanItem();
          copy.setId(newId());
          copy.setKind(source.getKind());
          copy.setRefId(source.getRefId());
          copy.setName(source.getName());
          copy.setImageUrl(source.getImageUrl());
          copy.setMealType(source.getMealType());
          copy.setServings(source.getServings());
          copy.setMinutes(source.getMinutes());
          copy.setSets(source.getSets());
          copy.setReps(source.getReps());
          copy.setCalories(source.getCalories());
          copy.setUnitCalories(source.getUnitCalories());
          copy.setTime(source.getTime());
          copy.setNote(source.getNote());
          return copy;
     }

     /** Sets calories from unit calories and the amount (servings for meals, minutes for workouts). */
     public static void recalculate(PlanItem item) {
          if (item.getUnitCalories() == null) {
               return;
          }
          double amount = item.getKind() == PlanItem.Kind.MEAL
                    ? (item.getServings() == null ? 1.0 : item.getServings())
                    : (item.getMinutes() == null ? 0 : item.getMinutes());
          item.setCalories((int) Math.round(item.getUnitCalories() * amount));
     }

     public static String newId() {
          return UUID.randomUUID().toString();
     }

     private static PlanItem base(PlanItemRequest request) {
          PlanItem item = new PlanItem();
          item.setId(newId());
          item.setTime(request.time());
          item.setNote(request.note());
          return item;
     }

     private static int caloriesOf(Integer calo) {
          return calo == null ? 0 : calo;
     }
}
