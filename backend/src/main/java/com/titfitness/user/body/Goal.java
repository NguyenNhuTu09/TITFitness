package com.titfitness.user.body;

/** What the user wants; the offset is added to TDEE to suggest a daily calorie target. */
public enum Goal {
     /** About 0.5 kg a week. */
     LOSE_WEIGHT(-500),
     MAINTAIN(0),
     /** Lean gain, about 0.25–0.3 kg a week. */
     GAIN_MUSCLE(300);

     private final int calorieOffset;

     Goal(int calorieOffset) {
          this.calorieOffset = calorieOffset;
     }

     public int calorieOffset() {
          return calorieOffset;
     }
}
