package com.titfitness.seed;

import com.titfitness.common.visibility.Visibility;
import com.titfitness.social.follow.Follow;
import com.titfitness.social.follow.FollowStatus;

import com.titfitness.exercise.Exercise;
import com.titfitness.food.Food;
import com.titfitness.plan.DayPlan;
import com.titfitness.plan.PlanItem;
import com.titfitness.plan.PlanItemFactory;
import com.titfitness.plan.dto.PlanItemRequest;
import com.titfitness.plan.Plan;
import com.titfitness.plan.PlanStatus;
import com.titfitness.user.Role;
import com.titfitness.user.User;
import com.titfitness.user.body.ActivityLevel;
import com.titfitness.user.body.BodyLog;
import com.titfitness.user.body.BodyProfile;
import com.titfitness.user.body.Goal;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;
import java.util.function.Consumer;
import org.bson.types.ObjectId;

/**
 * Builds the demo data set in memory. Ids are assigned here, so documents can reference each other
 * (authors, likes, plan days) before anything is written to MongoDB.
 *
 * <p>The random generator has a fixed seed: running the seeder twice on the same day gives the same
 * data (apart from ids and timestamps).
 */
class DemoDataFactory {

     record DemoData(List<User> users, List<Food> foods, List<Exercise> exercises, List<Plan> plans,
               List<DayPlan> dayPlans, List<BodyLog> bodyLogs, List<Follow> follows) {
     }

     private final String passwordHash;
     private final LocalDate today;
     private final Random random = new Random(2026);

     DemoDataFactory(String passwordHash, LocalDate today) {
          this.passwordHash = passwordHash;
          this.today = today;
     }

     DemoData create() {
          List<User> users = SeedCatalog.USERS.stream().map(this::user).toList();
          List<String> userIds = users.stream().map(User::getId).toList();
          // Content is written by the admin, the manager and the regular users alike.
          List<Food> foods = new ArrayList<>();
          for (int i = 0; i < SeedCatalog.FOODS.size(); i++) {
               foods.add(food(SeedCatalog.FOODS.get(i), userIds.get(i % userIds.size()), userIds, i));
          }
          List<Exercise> exercises = new ArrayList<>();
          for (int i = 0; i < SeedCatalog.EXERCISES.size(); i++) {
               exercises.add(exercise(SeedCatalog.EXERCISES.get(i), userIds.get(i % userIds.size()), userIds, i));
          }

          List<Plan> plans = new ArrayList<>();
          List<DayPlan> dayPlans = new ArrayList<>();
          List<User> members = users.stream().filter(user -> user.getRole() == Role.User).toList();
          for (int i = 0; i < members.size(); i++) {
               String ownerId = members.get(i).getId();
               SeedCatalog.DemoPlan active = SeedCatalog.ACTIVE_PLANS.get(i % SeedCatalog.ACTIVE_PLANS.size());
               addPlan(plans, dayPlans, ownerId, active, today.minusDays(10), today.plusDays(17),
                         PlanStatus.IN_PROGRESS, foods, exercises);
               SeedCatalog.DemoPlan done = SeedCatalog.COMPLETED_PLANS.get(i % SeedCatalog.COMPLETED_PLANS.size());
               addPlan(plans, dayPlans, ownerId, done, today.minusDays(45), today.minusDays(32),
                         PlanStatus.COMPLETED, foods, exercises);
          }
          List<BodyLog> bodyLogs = new ArrayList<>();
          for (int i = 0; i < members.size(); i++) {
               bodyLogs.addAll(bodyProfileAndLogs(members.get(i), BODIES.get(i % BODIES.size())));
          }
          foods.forEach(food -> food.setVisibility(Visibility.PUBLIC));
          exercises.forEach(exercise -> exercise.setVisibility(Visibility.PUBLIC));
          // Finished plans are shared with everyone (Explore), the current ones with followers (feed).
          for (Plan plan : plans) {
               plan.setVisibility(plan.getStatus() == PlanStatus.COMPLETED ? Visibility.PUBLIC : Visibility.FOLLOWERS);
               plan.setCopyCount(random.nextInt(12));
          }
          return new DemoData(users, foods, exercises, plans, dayPlans, bodyLogs, follows(users));
     }

     /** Every account follows the next three, so each has followers and a feed. */
     private List<Follow> follows(List<User> users) {
          List<Follow> follows = new ArrayList<>();
          for (int i = 0; i < users.size(); i++) {
               for (int step = 1; step <= 3 && step < users.size(); step++) {
                    User followee = users.get((i + step) % users.size());
                    follows.add(new Follow(users.get(i).getId(), followee.getId(), FollowStatus.ACTIVE,
                              atStartOfDay(today.minusDays(20L + 3L * i + step))));
               }
          }
          return follows;
     }

     /** Height, starting weight, activity, goal, weekly weight change (kg) for the regular demo users. */
     private record DemoBody(int heightCm, double startKg, ActivityLevel activity, Goal goal, double weeklyChangeKg) {
     }

     private static final List<DemoBody> BODIES = List.of(
               new DemoBody(158, 58.0, ActivityLevel.LIGHT, Goal.LOSE_WEIGHT, -0.4),
               new DemoBody(172, 64.0, ActivityLevel.ACTIVE, Goal.GAIN_MUSCLE, 0.25),
               new DemoBody(163, 55.0, ActivityLevel.MODERATE, Goal.MAINTAIN, 0.0),
               new DemoBody(176, 82.0, ActivityLevel.SEDENTARY, Goal.LOSE_WEIGHT, -0.5));

     /** Sets the user's body profile and adds a weight entry every 3 days over the last 8 weeks. */
     private List<BodyLog> bodyProfileAndLogs(User user, DemoBody demo) {
          List<BodyLog> logs = new ArrayList<>();
          double weight = demo.startKg();
          for (int daysAgo = 56; daysAgo >= 0; daysAgo -= 3) {
               weight += demo.weeklyChangeKg() * 3 / 7 + (random.nextDouble() - 0.5) * 0.4;
               BodyLog log = new BodyLog();
               log.setId(newId());
               log.setUserId(user.getId());
               log.setDate(today.minusDays(daysAgo));
               log.setWeightKg(Math.round(weight * 10) / 10.0);
               logs.add(log);
          }
          BodyProfile body = new BodyProfile();
          body.setHeightCm(demo.heightCm());
          body.setWeightKg(logs.getLast().getWeightKg());
          body.setActivityLevel(demo.activity());
          body.setGoal(demo.goal());
          user.setBody(body);
          return logs;
     }

     private User user(SeedCatalog.DemoUser demo) {
          User user = new User();
          user.setId(newId());
          user.setLastFirstName(demo.fullName());
          user.setUserName(demo.userName());
          user.setEmail(demo.email());
          user.setPassword(passwordHash);
          user.setGender(demo.gender());
          user.setBirthDate(LocalDate.parse(demo.birthDate()));
          user.setPhone(demo.phone());
          user.setAddress(demo.address());
          user.setAvatar(SeedCatalog.AVATARS + URLEncoder.encode(demo.fullName(), StandardCharsets.UTF_8));
          user.setRole(Role.valueOf(demo.role()));
          stamp(user::setCreatedAt, user::setUpdatedAt, 90);
          return user;
     }

     private Food food(SeedCatalog.DemoFood demo, String authorId, List<String> userIds, int index) {
          Food food = new Food();
          food.setId(newId());
          food.setUserId(authorId);
          food.setNameFood(demo.name());
          food.setTypeFood(demo.type());
          food.setSupport(demo.support());
          food.setRation(demo.ration());
          food.setCalo(demo.calo());
          food.setMainMaterial(demo.mainMaterial());
          food.setAuxiliaryMaterials(demo.auxiliaryMaterials());
          food.setAdditives(demo.additives());
          food.setCookingMethod(demo.cookingMethod());
          food.setDescFood(demo.description());
          food.setCountry(demo.country());
          food.setImageFood(SeedCatalog.MEAL_IMAGES + demo.image());
          // Step photos are optional in the app; the demo steps are text only.
          food.setPreparationMethods(demo.steps().stream()
                    .map(step -> new Food.PreparationMethod(null, step))
                    .toList());
          food.setLikes(someOf(userIds));
          food.setSaves(someOf(userIds));
          stamp(food::setCreatedAt, food::setUpdatedAt, 60 - index);
          return food;
     }

     private Exercise exercise(SeedCatalog.DemoExercise demo, String authorId, List<String> userIds, int index) {
          Exercise exercise = new Exercise();
          exercise.setId(newId());
          exercise.setUserId(authorId);
          exercise.setNameExer(demo.name());
          exercise.setTypeExer(demo.type());
          exercise.setSupport(demo.support());
          exercise.setRation(demo.ration());
          exercise.setCalo(demo.calo());
          exercise.setTime(demo.minutes());
          exercise.setDifficulty(demo.difficulty());
          exercise.setTargetAudience(demo.targetAudience());
          exercise.setDescExer(demo.description());
          String images = SeedCatalog.EXERCISE_IMAGES + demo.imageFolder() + "/";
          exercise.setImageExer(images + "0.jpg");
          exercise.setProcessing(List.of(
                    new Exercise.Processing(images + "0.jpg", demo.startStep()),
                    new Exercise.Processing(images + "1.jpg", demo.moveStep())));
          exercise.setLikes(someOf(userIds));
          exercise.setSaves(someOf(userIds));
          stamp(exercise::setCreatedAt, exercise::setUpdatedAt, 60 - index);
          return exercise;
     }

     /**
      * Same shape as PlanService#create: one day plan per calendar day, named "Ngày thứ N". Every day gets
      * breakfast, lunch and dinner and, except on rest days, a workout. Past days are mostly ticked off, today's
      * breakfast is done, later days are not started.
      */
     private void addPlan(List<Plan> plans, List<DayPlan> dayPlans, String ownerId, SeedCatalog.DemoPlan demo,
               LocalDate start, LocalDate end, PlanStatus status, List<Food> foods, List<Exercise> exercises) {
          Plan plan = new Plan();
          plan.setId(newId());
          plan.setUserId(ownerId);
          plan.setPlanName(demo.name());
          plan.setDescPlan(demo.description());
          plan.setDayStart(start);
          plan.setDayEnd(end);
          plan.setStatus(status);
          plan.setCreatedAt(atStartOfDay(start.minusDays(1)));
          plan.setUpdatedAt(Instant.now());
          plans.add(plan);

          int dayNumber = 1;
          for (LocalDate date = start; !date.isAfter(end); date = date.plusDays(1)) {
               DayPlan day = new DayPlan();
               day.setId(newId());
               day.setPlanId(plan.getId());
               day.setDayName("Ngày thứ " + dayNumber++);
               day.setDate(date);
               boolean past = date.isBefore(today);
               List<PlanItem> items = new ArrayList<>();
               items.add(meal(foods, date, PlanItem.MealType.BREAKFAST, LocalTime.of(7, 0), past || date.equals(today)));
               items.add(meal(foods, date, PlanItem.MealType.LUNCH, LocalTime.of(12, 0), past && random.nextInt(100) < 90));
               items.add(meal(foods, date, PlanItem.MealType.DINNER, LocalTime.of(19, 0), past && random.nextInt(100) < 85));
               if (dayNumber % 4 != 0) { // every 4th day is a rest day
                    items.add(workout(exercises, date, LocalTime.of(17, 30), past && random.nextInt(100) < 80));
               }
               day.setItems(items);
               if (past) {
                    // Snacks and walks that were not planned, to keep the totals near the plan's targets.
                    day.setExtraCaloIn(around(Math.max(0, demo.caloInTarget() - 1500), 150));
                    day.setExtraCaloOut(around(Math.max(0, demo.caloOutTarget() - 250), 80));
                    if (random.nextInt(3) == 0) {
                         day.setNote(SeedCatalog.NOTES.get(random.nextInt(SeedCatalog.NOTES.size())));
                    }
               }
               day.setCreatedAt(plan.getCreatedAt());
               day.setUpdatedAt(Instant.now());
               dayPlans.add(day);
          }
     }

     private PlanItem meal(List<Food> foods, LocalDate date, PlanItem.MealType type, LocalTime time, boolean done) {
          PlanItem item = PlanItemFactory.meal(foods.get(random.nextInt(foods.size())),
                    new PlanItemRequest(PlanItem.Kind.MEAL, "seed", type, 1.0, null, null, null, time, null));
          return markDone(item, done, date, time);
     }

     private PlanItem workout(List<Exercise> exercises, LocalDate date, LocalTime time, boolean done) {
          PlanItem item = PlanItemFactory.workout(exercises.get(random.nextInt(exercises.size())),
                    new PlanItemRequest(PlanItem.Kind.WORKOUT, "seed", null, null, null, null, null, time, null));
          return markDone(item, done, date, time);
     }

     private PlanItem markDone(PlanItem item, boolean done, LocalDate date, LocalTime time) {
          item.setDone(done);
          if (done) {
               item.setDoneAt(atStartOfDay(date).plusSeconds(time.toSecondOfDay()));
          }
          return item;
     }

     private Set<String> someOf(List<String> userIds) {
          Set<String> picked = new LinkedHashSet<>();
          for (String id : userIds) {
               if (random.nextInt(100) < 45) {
                    picked.add(id);
               }
          }
          return picked;
     }

     private int around(int target, int spread) {
          return Math.max(0, target - spread + random.nextInt(2 * spread + 1));
     }

     /** Spreads creation dates over the past weeks so "newest first" lists look natural. */
     private void stamp(Consumer<Instant> createdAt, Consumer<Instant> updatedAt,
               int daysAgo) {
          Instant created = atStartOfDay(today.minusDays(Math.max(1, daysAgo)))
                    .plus(8 + random.nextInt(12), ChronoUnit.HOURS);
          createdAt.accept(created);
          updatedAt.accept(created);
     }

     private static Instant atStartOfDay(LocalDate date) {
          return date.atStartOfDay().toInstant(ZoneOffset.UTC);
     }

     private static String newId() {
          return new ObjectId().toHexString();
     }
}
