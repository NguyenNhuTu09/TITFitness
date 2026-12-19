package com.titfitness.user.body.dto;

import com.titfitness.user.body.ActivityLevel;
import com.titfitness.user.body.BodyProfile;
import com.titfitness.user.body.Goal;

public record BodyProfileResponse(Integer heightCm, Double weightKg, ActivityLevel activityLevel, Goal goal,
          Integer dailyCalorieTarget) {

     public static BodyProfileResponse from(BodyProfile body) {
          if (body == null) {
               return new BodyProfileResponse(null, null, null, null, null);
          }
          return new BodyProfileResponse(body.getHeightCm(), body.getWeightKg(), body.getActivityLevel(),
                    body.getGoal(), body.getDailyCalorieTarget());
     }
}
