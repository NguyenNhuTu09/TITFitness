package com.titfitness.it;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.bson.Document;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.jayway.jsonpath.JsonPath;
import com.titfitness.support.IntegrationTest;

/** Meals and workouts inside plan days, calorie totals, progress, and plan edits / copies. */
class PlanItemsIntegrationTest extends IntegrationTest {

     private Tokens owner;
     private String planId;
     private String day1;
     private String day2;
     private String pho;   // 900 kcal for 2 servings -> 450 per serving
     private String run;   // 300 kcal in 30 minutes -> 10 per minute

     @BeforeEach
     void plan() throws Exception {
          owner = register("Owner", "owner@example.com");
          pho = id(mockMvc.perform(as(owner, json(post("/api/v1/foods"), """
                    {"nameFood":"Phở bò","typeFood":"Món chính","ration":2,"calo":900,"mainMaterial":"Bánh phở"}
                    """))).andReturn().getResponse().getContentAsString());
          run = id(mockMvc.perform(as(owner, json(post("/api/v1/exercises"), """
                    {"nameExer":"Chạy bộ","typeExer":"Cardio","calo":300,"time":30}
                    """))).andReturn().getResponse().getContentAsString());
          planId = id(mockMvc.perform(as(owner, json(post("/api/v1/plans"), """
                    {"planName":"Tuần 1","dayStart":"2027-01-04","dayEnd":"2027-01-06"}
                    """))).andReturn().getResponse().getContentAsString());
          String days = mockMvc.perform(as(owner, get("/api/v1/plans/" + planId + "/days")))
                    .andReturn().getResponse().getContentAsString();
          day1 = JsonPath.read(days, "$[0].id");
          day2 = JsonPath.read(days, "$[1].id");
     }

     @Test
     void addingItemsCopiesNamesAndScalesCalories() throws Exception {
          addMeal(day1, "BREAKFAST", 1.5, "07:30");
          mockMvc.perform(as(owner, json(post(items(day1)), """
                    {"kind":"WORKOUT","refId":"%s","minutes":45,"time":"17:00"}
                    """.formatted(run))))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.items", hasSize(2)))
                    .andExpect(jsonPath("$.items[0].name").value("Phở bò"))
                    .andExpect(jsonPath("$.items[0].calories").value(675))
                    .andExpect(jsonPath("$.items[0].mealType").value("BREAKFAST"))
                    .andExpect(jsonPath("$.items[1].calories").value(450))
                    .andExpect(jsonPath("$.items[1].minutes").value(45))
                    .andExpect(jsonPath("$.plannedCaloIn").value(675))
                    .andExpect(jsonPath("$.plannedCaloOut").value(450))
                    .andExpect(jsonPath("$.caloIn").value(0))
                    .andExpect(jsonPath("$.itemCount").value(2))
                    .andExpect(jsonPath("$.doneCount").value(0));
     }

     @Test
     void itemsAreOrderedByTimeWithUntimedLast() throws Exception {
          addMeal(day1, "DINNER", 1.0, null);
          addMeal(day1, "LUNCH", 1.0, "12:00");
          addMeal(day1, "BREAKFAST", 1.0, "07:00");

          mockMvc.perform(as(owner, get("/api/v1/plans/" + planId + "/days")))
                    .andExpect(jsonPath("$[0].items[*].mealType", contains("BREAKFAST", "LUNCH", "DINNER")));
     }

     @Test
     void tickingItemsDoneCountsTheirCaloriesAndPlanProgress() throws Exception {
          String meal = itemId(addMeal(day1, "LUNCH", 1.0, "12:00"));
          addMeal(day2, "LUNCH", 1.0, "12:00");
          mockMvc.perform(as(owner, json(put("/api/v1/plans/" + planId + "/days/" + day1), """
                    {"extraCaloIn":150}
                    """)));

          mockMvc.perform(as(owner, json(patch(items(day1) + "/" + meal), "{\"done\":true}")))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.items[0].done").value(true))
                    .andExpect(jsonPath("$.items[0].doneAt").isNotEmpty())
                    .andExpect(jsonPath("$.caloIn").value(600))
                    .andExpect(jsonPath("$.plannedCaloIn").value(600))
                    .andExpect(jsonPath("$.doneCount").value(1));
          mockMvc.perform(as(owner, get("/api/v1/plans/" + planId)))
                    .andExpect(jsonPath("$.itemCount").value(2))
                    .andExpect(jsonPath("$.doneCount").value(1))
                    .andExpect(jsonPath("$.progress").value(50));
          mockMvc.perform(as(owner, get("/api/v1/plans"))).andExpect(jsonPath("$[0].progress").value(50));

          mockMvc.perform(as(owner, json(patch(items(day1) + "/" + meal), "{\"done\":false}")))
                    .andExpect(jsonPath("$.items[0].doneAt").doesNotExist())
                    .andExpect(jsonPath("$.caloIn").value(150));
     }

     @Test
     void skippedItemsLeaveThePlannedCaloriesAndTheProgress() throws Exception {
          String lunch = itemId(addMeal(day1, "LUNCH", 1.0, "12:00"));
          String dinner = itemId(addMeal(day1, "DINNER", 1.0, "19:00"));
          mockMvc.perform(as(owner, json(patch(items(day1) + "/" + lunch), "{\"done\":true}")))
                    .andExpect(status().isOk());

          mockMvc.perform(as(owner, json(patch(items(day1) + "/" + dinner), "{\"skipped\":true}")))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.items[1].skipped").value(true))
                    .andExpect(jsonPath("$.plannedCaloIn").value(450))
                    .andExpect(jsonPath("$.itemCount").value(1))
                    .andExpect(jsonPath("$.skippedCount").value(1));
          mockMvc.perform(as(owner, get("/api/v1/plans/" + planId)))
                    .andExpect(jsonPath("$.itemCount").value(1))
                    .andExpect(jsonPath("$.progress").value(100));

          // Ticking a skipped item un-skips it; skipping a done item un-ticks it.
          mockMvc.perform(as(owner, json(patch(items(day1) + "/" + dinner), "{\"done\":true}")))
                    .andExpect(jsonPath("$.items[1].skipped").value(false))
                    .andExpect(jsonPath("$.items[1].done").value(true))
                    .andExpect(jsonPath("$.skippedCount").value(0));
          mockMvc.perform(as(owner, json(patch(items(day1) + "/" + lunch), "{\"skipped\":true}")))
                    .andExpect(jsonPath("$.items[0].done").value(false))
                    .andExpect(jsonPath("$.items[0].doneAt").doesNotExist())
                    .andExpect(jsonPath("$.caloIn").value(450));
          mockMvc.perform(as(owner, json(patch(items(day1) + "/" + lunch), "{\"done\":true,\"skipped\":true}")))
                    .andExpect(status().isBadRequest());
     }

     @Test
     void changingTheAmountRecalculatesCalories() throws Exception {
          String meal = itemId(addMeal(day1, "LUNCH", 1.0, null));

          mockMvc.perform(as(owner, json(patch(items(day1) + "/" + meal), """
                    {"servings":2,"note":"Thêm trứng","minutes":99}
                    """)))
                    .andExpect(jsonPath("$.items[0].servings").value(2.0))
                    .andExpect(jsonPath("$.items[0].calories").value(900))
                    .andExpect(jsonPath("$.items[0].minutes").doesNotExist())
                    .andExpect(jsonPath("$.items[0].note").value("Thêm trứng"));
     }

     @Test
     void itemsKeepTheirCopyWhenTheFoodChangesOrIsDeleted() throws Exception {
          addMeal(day1, "LUNCH", 1.0, null);
          mockMvc.perform(as(owner, delete("/api/v1/foods/" + pho))).andExpect(status().isNoContent());

          mockMvc.perform(as(owner, get("/api/v1/plans/" + planId + "/days")))
                    .andExpect(jsonPath("$[0].items[0].name").value("Phở bò"))
                    .andExpect(jsonPath("$[0].items[0].calories").value(450));
     }

     @Test
     void itemsCanMoveToAnotherDayOfTheSamePlan() throws Exception {
          String meal = itemId(addMeal(day1, "LUNCH", 1.0, null));

          mockMvc.perform(as(owner, json(patch(items(day1) + "/" + meal), "{\"dayId\":\"" + day2 + "\",\"done\":true}")))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.id").value(day2))
                    .andExpect(jsonPath("$.items[0].id").value(meal))
                    .andExpect(jsonPath("$.items[0].done").value(true));
          mockMvc.perform(as(owner, get("/api/v1/plans/" + planId + "/days")))
                    .andExpect(jsonPath("$[0].items", hasSize(0)))
                    .andExpect(jsonPath("$[1].items", hasSize(1)));
     }

     @Test
     void deletingAnItem() throws Exception {
          String meal = itemId(addMeal(day1, "LUNCH", 1.0, null));

          mockMvc.perform(as(owner, delete(items(day1) + "/" + meal)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.items", hasSize(0)));
          mockMvc.perform(as(owner, delete(items(day1) + "/" + meal))).andExpect(status().isNotFound());
     }

     @Test
     void invalidItemsAreRejected() throws Exception {
          mockMvc.perform(as(owner, json(post(items(day1)), "{\"kind\":\"MEAL\",\"refId\":\"missing\"}")))
                    .andExpect(status().isNotFound());
          mockMvc.perform(as(owner, json(post(items(day1)), "{\"kind\":\"NAP\",\"refId\":\"" + pho + "\"}")))
                    .andExpect(status().isBadRequest());
          mockMvc.perform(as(owner, json(post(items(day1)), """
                    {"kind":"MEAL","refId":"%s","servings":100}
                    """.formatted(pho))))
                    .andExpect(status().isBadRequest());
     }

     @Test
     void otherUsersCannotTouchItems() throws Exception {
          String meal = itemId(addMeal(day1, "LUNCH", 1.0, null));
          Tokens stranger = register("Stranger", "stranger@example.com");

          mockMvc.perform(as(stranger, json(post(items(day1)), "{\"kind\":\"MEAL\",\"refId\":\"" + pho + "\"}")))
                    .andExpect(status().isNotFound());
          mockMvc.perform(as(stranger, json(patch(items(day1) + "/" + meal), "{\"done\":true}")))
                    .andExpect(status().isNotFound());
          mockMvc.perform(as(stranger, delete(items(day1) + "/" + meal))).andExpect(status().isNotFound());
          // A day of another plan cannot be used as a move target either.
          String otherPlan = id(mockMvc.perform(as(owner, json(post("/api/v1/plans"), """
                    {"planName":"Khác","dayStart":"2027-02-01","dayEnd":"2027-02-01"}
                    """))).andReturn().getResponse().getContentAsString());
          String otherDay = JsonPath.read(mockMvc.perform(as(owner, get("/api/v1/plans/" + otherPlan + "/days")))
                    .andReturn().getResponse().getContentAsString(), "$[0].id");
          mockMvc.perform(as(owner, json(patch(items(day1) + "/" + meal), "{\"dayId\":\"" + otherDay + "\"}")))
                    .andExpect(status().isNotFound());
     }

     @Test
     void patchRenamesAndCompletesAPlan() throws Exception {
          mockMvc.perform(as(owner, json(patch("/api/v1/plans/" + planId), """
                    {"planName":"Tuần đầu tiên","status":"COMPLETED"}
                    """)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.planName").value("Tuần đầu tiên"))
                    .andExpect(jsonPath("$.status").value("COMPLETED"))
                    .andExpect(jsonPath("$.dayStart").value("2027-01-04"));
          mockMvc.perform(as(owner, json(patch("/api/v1/plans/" + planId), "{\"status\":\"PAUSED\"}")))
                    .andExpect(status().isBadRequest());
     }

     @Test
     void duplicateCopiesItemsToNewDatesNotDone() throws Exception {
          String meal = itemId(addMeal(day2, "DINNER", 1.0, "19:00"));
          mockMvc.perform(as(owner, json(patch(items(day2) + "/" + meal), "{\"done\":true}")));

          String copy = id(mockMvc.perform(as(owner, json(post("/api/v1/plans/" + planId + "/duplicate"), """
                    {"dayStart":"2027-01-11"}
                    """)))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.planName").value("Tuần 1 (bản sao)"))
                    .andExpect(jsonPath("$.dayEnd").value("2027-01-13"))
                    .andExpect(jsonPath("$.itemCount").value(1))
                    .andExpect(jsonPath("$.doneCount").value(0))
                    .andReturn().getResponse().getContentAsString());

          mockMvc.perform(as(owner, get("/api/v1/plans/" + copy + "/days")))
                    .andExpect(jsonPath("$", hasSize(3)))
                    .andExpect(jsonPath("$[1].date").value("2027-01-12"))
                    .andExpect(jsonPath("$[1].items[0].name").value("Phở bò"))
                    .andExpect(jsonPath("$[1].items[0].done").value(false))
                    .andExpect(jsonPath("$[1].items[0].id").value(org.hamcrest.Matchers.not(meal)));
     }

     @Test
     void oldDaysKeepTheirCaloriesAsExtras() throws Exception {
          // A day written by the old app: only caloIn / caloOut, no items.
          mongoTemplate.getCollection("dayplans").updateOne(new Document("_id", new org.bson.types.ObjectId(day1)),
                    new Document("$set", new Document("caloIn", 1800).append("caloOut", 400))
                              .append("$unset", new Document("items", "")));

          mockMvc.perform(as(owner, get("/api/v1/plans/" + planId + "/days")))
                    .andExpect(jsonPath("$[0].items", hasSize(0)))
                    .andExpect(jsonPath("$[0].extraCaloIn").value(1800))
                    .andExpect(jsonPath("$[0].caloIn").value(1800))
                    .andExpect(jsonPath("$[0].caloOut").value(400));
          addMeal(day1, "LUNCH", 1.0, null);
     }

     private String addMeal(String dayId, String mealType, double servings, String time) throws Exception {
          String timeJson = time == null ? "" : ",\"time\":\"" + time + "\"";
          return mockMvc.perform(as(owner, json(post(items(dayId)), """
                    {"kind":"MEAL","refId":"%s","mealType":"%s","servings":%s%s}
                    """.formatted(pho, mealType, servings, timeJson))))
                    .andExpect(status().isCreated())
                    .andReturn().getResponse().getContentAsString();
     }

     /** Id of the most recently added item in a day response (items are sorted by time, so search by order). */
     private static String itemId(String dayJson) {
          java.util.List<String> ids = JsonPath.read(dayJson, "$.items[*].id");
          return ids.getLast();
     }

     private String items(String dayId) {
          return "/api/v1/plans/" + planId + "/days/" + dayId + "/items";
     }

     private static String id(String json) {
          return JsonPath.read(json, "$.id");
     }
}
