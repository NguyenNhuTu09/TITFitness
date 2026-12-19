package com.titfitness.it;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import com.jayway.jsonpath.JsonPath;
import com.titfitness.support.IntegrationTest;

/** Today's dashboard numbers, range stats and the streak, computed from plan items and weight logs. */
class StatsIntegrationTest extends IntegrationTest {

     private static final String STATS = "/api/v1/users/me/stats";

     @Autowired
     private Clock clock;

     private LocalDate today;
     private Tokens owner;
     private String planId;
     private List<String> dayIds;   // the day before yesterday, yesterday, today
     private String pho;            // 450 kcal per serving
     private String run;            // 10 kcal per minute

     @BeforeEach
     void plan() throws Exception {
          today = LocalDate.now(clock);
          owner = register("Owner", "owner@example.com");
          pho = id(mockMvc.perform(as(owner, json(post("/api/v1/foods"), """
                    {"nameFood":"Phở bò","typeFood":"Món chính","ration":1,"calo":450,"mainMaterial":"Bánh phở"}
                    """))).andReturn().getResponse().getContentAsString());
          run = id(mockMvc.perform(as(owner, json(post("/api/v1/exercises"), """
                    {"nameExer":"Chạy bộ","typeExer":"Cardio","calo":300,"time":30}
                    """))).andReturn().getResponse().getContentAsString());
          planId = id(mockMvc.perform(as(owner, json(post("/api/v1/plans"), """
                    {"planName":"Tuần này","dayStart":"%s","dayEnd":"%s"}
                    """.formatted(today.minusDays(2), today)))).andReturn().getResponse().getContentAsString());
          dayIds = JsonPath.read(mockMvc.perform(as(owner, get("/api/v1/plans/" + planId + "/days")))
                    .andReturn().getResponse().getContentAsString(), "$[*].id");
     }

     @Test
     void todayShowsItemsNextUpRemainingCaloriesAndStreak() throws Exception {
          tick(addMeal(0, "07:00"));
          tick(addMeal(1, "07:00"));
          String breakfast = addMeal(2, "00:00");
          addMeal(2, null);
          addWorkout(2, 40, "23:59");
          mockMvc.perform(as(owner, json(put("/api/v1/users/me/body"), "{\"dailyCalorieTarget\":2000}")))
                    .andExpect(status().isOk());

          mockMvc.perform(as(owner, get(STATS + "/today")))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.date").value(today.toString()))
                    .andExpect(jsonPath("$.items", hasSize(3)))
                    .andExpect(jsonPath("$.items[0].planName").value("Tuần này"))
                    .andExpect(jsonPath("$.items[0].dayId").value(dayIds.get(2)))
                    .andExpect(jsonPath("$.items[2].item.time").doesNotExist())
                    .andExpect(jsonPath("$.next.item.kind").value("WORKOUT"))
                    .andExpect(jsonPath("$.stats.plannedCaloIn").value(900))
                    .andExpect(jsonPath("$.stats.plannedCaloOut").value(400))
                    .andExpect(jsonPath("$.stats.caloIn").value(0))
                    .andExpect(jsonPath("$.energy.target").value(2000))
                    .andExpect(jsonPath("$.remainingCalories").value(2000))
                    .andExpect(jsonPath("$.streak.current").value(2))
                    .andExpect(jsonPath("$.streak.best").value(2));

          tick(breakfast);
          mockMvc.perform(as(owner, get(STATS + "/today")))
                    .andExpect(jsonPath("$.stats.caloIn").value(450))
                    .andExpect(jsonPath("$.stats.active").value(true))
                    .andExpect(jsonPath("$.remainingCalories").value(1550))
                    .andExpect(jsonPath("$.streak.current").value(3))
                    .andExpect(jsonPath("$.streak.lastActiveDate").value(today.toString()));
     }

     @Test
     void todayWithoutPlansOrProfileStillAnswers() throws Exception {
          Tokens newcomer = register("New", "new@example.com");

          mockMvc.perform(as(newcomer, get(STATS + "/today")))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.items", hasSize(0)))
                    .andExpect(jsonPath("$.next").doesNotExist())
                    .andExpect(jsonPath("$.remainingCalories").doesNotExist())
                    .andExpect(jsonPath("$.energy.missing", hasSize(4)))
                    .andExpect(jsonPath("$.streak.current").value(0))
                    .andExpect(jsonPath("$.weightLoggedToday").value(false));
     }

     @Test
     void rangeListsEveryDayWithTotalsAndWeights() throws Exception {
          tick(addMeal(0, "12:00"));
          addMeal(0, "19:00");
          tick(addWorkout(1, 30, "17:00"));
          logWeight(today.minusDays(3), 71.0);
          logWeight(today.minusDays(1), 70.4);

          mockMvc.perform(as(owner, get(STATS).param("from", today.minusDays(3).toString())
                    .param("to", today.toString())))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.days", hasSize(4)))
                    .andExpect(jsonPath("$.days[0].date").value(today.minusDays(3).toString()))
                    .andExpect(jsonPath("$.days[0].itemCount").value(0))
                    .andExpect(jsonPath("$.days[0].weightKg").value(71.0))
                    .andExpect(jsonPath("$.days[1].caloIn").value(450))
                    .andExpect(jsonPath("$.days[1].plannedCaloIn").value(900))
                    .andExpect(jsonPath("$.days[2].caloOut").value(300))
                    .andExpect(jsonPath("$.days[2].workoutMinutes").value(30))
                    .andExpect(jsonPath("$.summary.activeDays").value(2))
                    .andExpect(jsonPath("$.summary.itemCount").value(3))
                    .andExpect(jsonPath("$.summary.doneCount").value(2))
                    .andExpect(jsonPath("$.summary.completionRate").value(67))
                    .andExpect(jsonPath("$.summary.workoutsDone").value(1))
                    .andExpect(jsonPath("$.summary.weightChangeKg").value(-0.6))
                    .andExpect(jsonPath("$.target").doesNotExist());
     }

     @Test
     void rangeDefaultsToTheLastWeekAndOnlyCountsTheUsersOwnPlans() throws Exception {
          tick(addMeal(2, null));
          Tokens other = register("Other", "other@example.com");

          mockMvc.perform(as(owner, get(STATS)))
                    .andExpect(jsonPath("$.from").value(today.minusDays(6).toString()))
                    .andExpect(jsonPath("$.to").value(today.toString()))
                    .andExpect(jsonPath("$.days", hasSize(7)))
                    .andExpect(jsonPath("$.summary.doneCount").value(1));
          mockMvc.perform(as(other, get(STATS))).andExpect(jsonPath("$.summary.itemCount").value(0));
     }

     @Test
     void badRangesAndAnonymousCallsAreRejected() throws Exception {
          mockMvc.perform(as(owner, get(STATS).param("from", "2027-02-01").param("to", "2027-01-01")))
                    .andExpect(status().isBadRequest());
          mockMvc.perform(as(owner, get(STATS).param("from", "2025-01-01").param("to", "2027-01-01")))
                    .andExpect(status().isBadRequest());
          mockMvc.perform(get(STATS + "/today")).andExpect(status().isUnauthorized());
          mockMvc.perform(get(STATS)).andExpect(status().isUnauthorized());
     }

     private String addMeal(int day, String time) throws Exception {
          String timeJson = time == null ? "" : ",\"time\":\"" + time + "\"";
          return addItem(day, """
                    {"kind":"MEAL","refId":"%s","mealType":"LUNCH"%s}
                    """.formatted(pho, timeJson));
     }

     private String addWorkout(int day, int minutes, String time) throws Exception {
          return addItem(day, """
                    {"kind":"WORKOUT","refId":"%s","minutes":%d,"time":"%s"}
                    """.formatted(run, minutes, time));
     }

     /** Adds an item and returns "dayId/itemId" of the new item. */
     private String addItem(int day, String body) throws Exception {
          String before = mockMvc.perform(as(owner, get("/api/v1/plans/" + planId + "/days")))
                    .andReturn().getResponse().getContentAsString();
          List<String> known = JsonPath.read(before, "$[" + day + "].items[*].id");
          String json = mockMvc.perform(as(owner, json(post(items(dayIds.get(day))), body)))
                    .andExpect(status().isCreated())
                    .andReturn().getResponse().getContentAsString();
          List<String> ids = JsonPath.read(json, "$.items[*].id");
          String added = ids.stream().filter(itemId -> !known.contains(itemId)).findFirst().orElseThrow();
          return dayIds.get(day) + "/items/" + added;
     }

     private void tick(String dayAndItem) throws Exception {
          mockMvc.perform(as(owner, json(patch("/api/v1/plans/" + planId + "/days/" + dayAndItem), "{\"done\":true}")))
                    .andExpect(status().isOk());
     }

     private void logWeight(LocalDate date, double kg) throws Exception {
          mockMvc.perform(as(owner, json(post("/api/v1/users/me/body-logs"), """
                    {"date":"%s","weightKg":%s}
                    """.formatted(date, kg)))).andExpect(status().isOk());
     }

     private String items(String dayId) {
          return "/api/v1/plans/" + planId + "/days/" + dayId + "/items";
     }

     private static String id(String json) {
          return JsonPath.read(json, "$.id");
     }
}
