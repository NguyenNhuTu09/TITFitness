package com.titfitness.user.body;

import java.time.LocalDate;
import java.time.Period;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import com.titfitness.user.User;
import com.titfitness.user.body.dto.EnergyResponse;

/**
 * Daily energy needs from the user's body profile.
 *
 * <ul>
 *   <li>BMR (energy at rest), Mifflin–St Jeor: 10 × kg + 6.25 × cm − 5 × age + 5 (male) or − 161 (female).
 *       When the sex is unknown the midpoint (−78) is used.</li>
 *   <li>TDEE (energy per day) = BMR × activity factor.</li>
 *   <li>Suggested target = TDEE + goal offset, never below a common safe minimum intake (1500 kcal male,
 *       1200 female, 1350 unknown).</li>
 * </ul>
 */
public final class EnergyCalculator {

     private EnergyCalculator() {
     }

     public static EnergyResponse calculate(User user, LocalDate today) {
          BodyProfile body = user.getBody() == null ? new BodyProfile() : user.getBody();
          List<String> missing = new ArrayList<>();
          if (user.getBirthDate() == null) {
               missing.add("birthDate");
          }
          if (body.getHeightCm() == null) {
               missing.add("heightCm");
          }
          if (body.getWeightKg() == null) {
               missing.add("weightKg");
          }
          if (body.getActivityLevel() == null) {
               missing.add("activityLevel");
          }
          Goal goal = body.getGoal() == null ? Goal.MAINTAIN : body.getGoal();
          if (!missing.isEmpty()) {
               return new EnergyResponse(null, null, null, body.getDailyCalorieTarget(), goal, missing);
          }

          int age = Period.between(user.getBirthDate(), today).getYears();
          Sex sex = Sex.of(user.getGender());
          double bmr = 10 * body.getWeightKg() + 6.25 * body.getHeightCm() - 5 * age + sex.bmrConstant;
          double tdee = bmr * body.getActivityLevel().factor();
          int suggested = (int) Math.round(Math.max(tdee + goal.calorieOffset(), sex.minimumIntake));
          Integer target = body.getDailyCalorieTarget() != null ? body.getDailyCalorieTarget() : suggested;
          return new EnergyResponse((int) Math.round(bmr), (int) Math.round(tdee), suggested, target, goal, List.of());
     }

     enum Sex {
          MALE(5, 1500), FEMALE(-161, 1200), UNKNOWN(-78, 1350);

          final int bmrConstant;
          final int minimumIntake;

          Sex(int bmrConstant, int minimumIntake) {
               this.bmrConstant = bmrConstant;
               this.minimumIntake = minimumIntake;
          }

          /** The app stores gender as free text: "Nam" / "Nữ" from the sign-up form, or English words. */
          static Sex of(String gender) {
               if (gender == null) {
                    return UNKNOWN;
               }
               return switch (gender.trim().toLowerCase(Locale.ROOT)) {
                    case "nam", "male", "m" -> MALE;
                    case "nữ", "nu", "female", "f" -> FEMALE;
                    default -> UNKNOWN;
               };
          }
     }
}
