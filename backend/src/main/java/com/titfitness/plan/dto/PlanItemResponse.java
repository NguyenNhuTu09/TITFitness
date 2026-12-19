package com.titfitness.plan.dto;

import java.time.Instant;
import java.time.LocalTime;

import com.titfitness.plan.PlanItem;

public record PlanItemResponse(String id, PlanItem.Kind kind, String refId, String name, String imageUrl,
          PlanItem.MealType mealType, Double servings, Integer minutes, Integer sets, Integer reps, Integer calories,
          LocalTime time, String note, boolean done, Instant doneAt, boolean skipped) {

     public static PlanItemResponse from(PlanItem item) {
          return new PlanItemResponse(item.getId(), item.getKind(), item.getRefId(), item.getName(), item.getImageUrl(),
                    item.getMealType(), item.getServings(), item.getMinutes(), item.getSets(), item.getReps(),
                    item.getCalories(), item.getTime(), item.getNote(), item.isDone(), item.getDoneAt(), item.isSkipped());
     }
}
