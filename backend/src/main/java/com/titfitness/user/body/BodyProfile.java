package com.titfitness.user.body;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Body measurements and goal, embedded in the user document as {@code body}. Every field is optional. */
@Getter
@Setter
@NoArgsConstructor
public class BodyProfile {

     private Integer heightCm;
     /** Latest known weight; also updated when a newer weight is logged. */
     private Double weightKg;
     private ActivityLevel activityLevel;
     private Goal goal;
     /** A target the user set themselves; when empty the suggested target is used. */
     private Integer dailyCalorieTarget;
}
