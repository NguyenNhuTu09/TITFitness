package com.titfitness.seed;

import static org.assertj.core.api.Assertions.assertThat;

import com.titfitness.food.Food;
import com.titfitness.plan.DayPlan;
import com.titfitness.plan.PlanItem;
import com.titfitness.plan.dto.DayPlanResponse;
import com.titfitness.plan.Plan;
import com.titfitness.plan.PlanStatus;
import com.titfitness.user.Role;
import com.titfitness.user.User;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;

class DemoDataFactoryTest {

     private static final LocalDate TODAY = LocalDate.of(2026, 12, 8);

     private final DemoDataFactory.DemoData data = new DemoDataFactory("$2a$hash", TODAY).create();

     @Test
     void createsUsersWithUniqueEmailsAndEveryRole() {
          assertThat(data.users()).extracting(User::getEmail).doesNotHaveDuplicates();
          assertThat(data.users()).extracting(User::getRole).contains(Role.Admin, Role.Manager, Role.User);
          assertThat(data.users()).allSatisfy(user -> {
               assertThat(user.getPassword()).isEqualTo("$2a$hash");
               assertThat(user.getAvatar()).startsWith("https://");
          });
     }

     @Test
     void foodsAndExercisesHaveExternalImagesAndKnownAuthors() {
          Set<String> userIds = data.users().stream().map(User::getId).collect(Collectors.toSet());

          assertThat(data.foods()).hasSizeGreaterThanOrEqualTo(20).allSatisfy(food -> {
               assertThat(food.getImageFood()).startsWith(SeedCatalog.MEAL_IMAGES).endsWith(".jpg");
               assertThat(food.getTypeFood()).isIn("Đồ uống", "Thức ăn liền", "Salad");
               assertThat(food.getPreparationMethods()).isNotEmpty();
               assertThat(userIds).contains(food.getUserId()).containsAll(food.getLikes());
          });
          assertThat(data.exercises()).hasSizeGreaterThanOrEqualTo(15).allSatisfy(exercise -> {
               assertThat(exercise.getImageExer()).startsWith(SeedCatalog.EXERCISE_IMAGES).endsWith("/0.jpg");
               assertThat(exercise.getProcessing()).hasSize(2);
               assertThat(userIds).contains(exercise.getUserId());
          });
          assertThat(data.foods()).extracting(Food::getNameFood).doesNotHaveDuplicates();
     }

     @Test
     void everyPlanHasOneDayPerCalendarDayAndOnlyPastDaysAreLogged() {
          Map<String, List<DayPlan>> daysByPlan = data.dayPlans().stream()
                    .collect(Collectors.groupingBy(DayPlan::getPlanId));

          assertThat(data.plans()).isNotEmpty().allSatisfy(plan -> {
               List<DayPlan> days = daysByPlan.get(plan.getId());
               long expected = plan.getDayStart().datesUntil(plan.getDayEnd().plusDays(1)).count();
               assertThat(days).hasSize((int) expected);
               assertThat(days.getFirst().getDayName()).isEqualTo("Ngày thứ 1");
               assertThat(days.getFirst().getDate()).isEqualTo(plan.getDayStart());
          });
          assertThat(data.dayPlans()).allSatisfy(day -> assertThat(day.getItems()).hasSizeBetween(3, 4)
                    .allSatisfy(item -> assertThat(item.getCalories()).isNotNull()));
          assertThat(data.dayPlans()).filteredOn(day -> day.getDate().isAfter(TODAY))
                    .allSatisfy(day -> {
                         assertThat(day.getItems()).noneMatch(PlanItem::isDone);
                         assertThat(DayPlanResponse.from(day).caloIn()).isZero();
                    });
          assertThat(data.dayPlans()).filteredOn(day -> day.getDate().isBefore(TODAY))
                    .allSatisfy(day -> assertThat(DayPlanResponse.from(day).caloIn()).isPositive());
          assertThat(data.plans()).extracting(Plan::getStatus)
                    .contains(PlanStatus.IN_PROGRESS, PlanStatus.COMPLETED);
     }

     @Test
     void onlyRegularUsersOwnPlans() {
          Set<String> memberIds = data.users().stream()
                    .filter(user -> user.getRole() == Role.User)
                    .map(User::getId)
                    .collect(Collectors.toSet());

          assertThat(data.plans()).extracting(Plan::getUserId).allMatch(memberIds::contains);
     }

     @Test
     void usersFollowEachOtherAndShareContent() {
          assertThat(data.follows()).isNotEmpty().allSatisfy(follow -> {
               assertThat(follow.getFollowerId()).isNotEqualTo(follow.getFolloweeId());
               assertThat(follow.getStatus()).isEqualTo(com.titfitness.social.follow.FollowStatus.ACTIVE);
          });
          assertThat(data.follows()).extracting(f -> f.getFollowerId() + ">" + f.getFolloweeId()).doesNotHaveDuplicates();
          assertThat(data.plans()).extracting(Plan::getVisibility)
                    .contains(com.titfitness.common.visibility.Visibility.PUBLIC,
                              com.titfitness.common.visibility.Visibility.FOLLOWERS);
     }
}
