package com.titfitness.it;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.jayway.jsonpath.JsonPath;
import com.titfitness.support.IntegrationTest;

class PlanIntegrationTest extends IntegrationTest {

     private static final String WEEK = """
               {"planName":"Tuần 1","dayStart":"2027-01-04","dayEnd":"2027-01-10","descPlan":"Giảm cân"}
               """;

     private Tokens owner;
     private Tokens stranger;

     @BeforeEach
     void users() throws Exception {
          owner = register("Owner", "owner@example.com");
          stranger = register("Stranger", "stranger@example.com");
     }

     @Test
     void creatingAPlanCreatesOneDayPerDate() throws Exception {
          String planId = create(WEEK);

          mockMvc.perform(as(owner, get("/api/v1/plans/" + planId + "/days")))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$", hasSize(7)))
                    .andExpect(jsonPath("$[0].date").value("2027-01-04"))
                    .andExpect(jsonPath("$[6].date").value("2027-01-10"));
          mockMvc.perform(as(owner, get("/api/v1/plans"))).andExpect(jsonPath("$", hasSize(1)));
     }

     @Test
     void invalidDateRangeIsRejected() throws Exception {
          mockMvc.perform(as(owner, json(post("/api/v1/plans"), """
                    {"planName":"Ngược","dayStart":"2027-01-10","dayEnd":"2027-01-04"}
                    """)))
                    .andExpect(status().isBadRequest());
     }

     @Test
     void ownerCanLogCaloriesForADay() throws Exception {
          String planId = create(WEEK);
          String dayId = firstDayId(planId);

          mockMvc.perform(as(owner, json(put("/api/v1/plans/" + planId + "/days/" + dayId), """
                    {"note":"Chạy 5 km","extraCaloIn":1800,"extraCaloOut":450}
                    """)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.extraCaloIn").value(1800))
                    .andExpect(jsonPath("$.caloIn").value(1800))
                    .andExpect(jsonPath("$.caloOut").value(450));
     }

     @Test
     void someoneElsesPlanLooksLikeItDoesNotExist() throws Exception {
          String planId = create(WEEK);
          String dayId = firstDayId(planId);

          mockMvc.perform(as(stranger, get("/api/v1/plans/" + planId))).andExpect(status().isNotFound());
          mockMvc.perform(as(stranger, get("/api/v1/plans/" + planId + "/days"))).andExpect(status().isNotFound());
          mockMvc.perform(as(stranger, json(put("/api/v1/plans/" + planId + "/days/" + dayId), """
                    {"extraCaloIn":1,"extraCaloOut":1}
                    """)))
                    .andExpect(status().isNotFound());
          mockMvc.perform(as(stranger, delete("/api/v1/plans/" + planId))).andExpect(status().isNotFound());
          mockMvc.perform(as(stranger, get("/api/v1/plans"))).andExpect(jsonPath("$", hasSize(0)));
     }

     @Test
     void deletingAPlanDeletesItsDays() throws Exception {
          String planId = create(WEEK);

          mockMvc.perform(as(owner, delete("/api/v1/plans/" + planId))).andExpect(status().isNoContent());

          mockMvc.perform(as(owner, get("/api/v1/plans/" + planId))).andExpect(status().isNotFound());
          assertThat(mongoTemplate.getCollection("dayplans").countDocuments()).isZero();
     }

     private String create(String body) throws Exception {
          String json = mockMvc.perform(as(owner, json(post("/api/v1/plans"), body)))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.status").value("IN_PROGRESS"))
                    .andReturn().getResponse().getContentAsString();
          return JsonPath.read(json, "$.id");
     }

     private String firstDayId(String planId) throws Exception {
          String json = mockMvc.perform(as(owner, get("/api/v1/plans/" + planId + "/days")))
                    .andReturn().getResponse().getContentAsString();
          return JsonPath.read(json, "$[0].id");
     }
}
