package com.titfitness.user.body;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;

import org.junit.jupiter.api.Test;

import com.titfitness.user.User;
import com.titfitness.user.body.dto.EnergyResponse;

class EnergyCalculatorTest {

     private static final LocalDate TODAY = LocalDate.of(2026, 12, 19);

     @Test
     void femaleModerateLosingWeight() {
          // BMR = 10*60 + 6.25*165 - 5*30 - 161 = 1320.25; TDEE = 1320.25 * 1.55 = 2046.4; target = 2046.4 - 500
          EnergyResponse energy = EnergyCalculator.calculate(user("Nữ", "1996-12-19", 165, 60.0,
                    ActivityLevel.MODERATE, Goal.LOSE_WEIGHT, null), TODAY);

          assertThat(energy.bmr()).isEqualTo(1320);
          assertThat(energy.tdee()).isEqualTo(2046);
          assertThat(energy.suggestedTarget()).isEqualTo(1546);
          assertThat(energy.target()).isEqualTo(1546);
          assertThat(energy.missing()).isEmpty();
     }

     @Test
     void maleSedentaryGainingMuscle() {
          // BMR = 800 + 1125 - 125 + 5 = 1805; TDEE = 1805 * 1.2 = 2166; target = 2166 + 300
          EnergyResponse energy = EnergyCalculator.calculate(user("Nam", "2001-06-01", 180, 80.0,
                    ActivityLevel.SEDENTARY, Goal.GAIN_MUSCLE, null), TODAY);

          assertThat(energy.bmr()).isEqualTo(1805);
          assertThat(energy.tdee()).isEqualTo(2166);
          assertThat(energy.suggestedTarget()).isEqualTo(2466);
     }

     @Test
     void ageCountsOnlyFullYears() {
          // Turns 30 tomorrow, so still 29: BMR is 5 kcal higher than at 30.
          EnergyResponse energy = EnergyCalculator.calculate(user("female", "1996-12-20", 165, 60.0,
                    ActivityLevel.MODERATE, Goal.MAINTAIN, null), TODAY);

          assertThat(energy.bmr()).isEqualTo(1325);
     }

     @Test
     void suggestionNeverGoesBelowASafeMinimum() {
          // BMR 926.5, TDEE 1111.8, minus 500 would be 612 kcal.
          EnergyResponse energy = EnergyCalculator.calculate(user("Nữ", "1966-01-01", 150, 45.0,
                    ActivityLevel.SEDENTARY, Goal.LOSE_WEIGHT, null), TODAY);

          assertThat(energy.suggestedTarget()).isEqualTo(1200);
     }

     @Test
     void unknownSexUsesTheMidpointAndOwnTargetWins() {
          EnergyResponse energy = EnergyCalculator.calculate(user(null, "1996-12-19", 165, 60.0,
                    ActivityLevel.MODERATE, null, 1800), TODAY);

          assertThat(energy.bmr()).isEqualTo(1403); // 1320.25 + 83
          assertThat(energy.goal()).isEqualTo(Goal.MAINTAIN);
          assertThat(energy.target()).isEqualTo(1800);
     }

     @Test
     void listsWhatIsMissing() {
          User user = new User();
          EnergyResponse energy = EnergyCalculator.calculate(user, TODAY);

          assertThat(energy.bmr()).isNull();
          assertThat(energy.missing()).containsExactly("birthDate", "heightCm", "weightKg", "activityLevel");
     }

     private static User user(String gender, String birthDate, int heightCm, double weightKg, ActivityLevel activity,
               Goal goal, Integer ownTarget) {
          User user = new User();
          user.setGender(gender);
          user.setBirthDate(LocalDate.parse(birthDate));
          BodyProfile body = new BodyProfile();
          body.setHeightCm(heightCm);
          body.setWeightKg(weightKg);
          body.setActivityLevel(activity);
          body.setGoal(goal);
          body.setDailyCalorieTarget(ownTarget);
          user.setBody(body);
          return user;
     }
}
