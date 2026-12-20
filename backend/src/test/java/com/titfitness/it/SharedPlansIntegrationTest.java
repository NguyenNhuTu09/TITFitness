package com.titfitness.it;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.jayway.jsonpath.JsonPath;
import com.titfitness.support.IntegrationTest;

/** Reading and copying other people's plans, by visibility. */
class SharedPlansIntegrationTest extends IntegrationTest {

     private Tokens an;
     private Tokens fan;
     private Tokens stranger;
     private String anId;
     private String plan;
     private String day;

     @BeforeEach
     void data() throws Exception {
          an = register("An", "an@example.com");
          fan = register("Fan", "fan@example.com");
          stranger = register("Stranger", "stranger@example.com");
          anId = JsonPath.read(mockMvc.perform(as(an, get("/api/v1/users/me"))).andReturn().getResponse()
                    .getContentAsString(), "$.id");
          mockMvc.perform(as(fan, put("/api/v1/users/" + anId + "/follow")));

          plan = JsonPath.read(mockMvc.perform(as(an, json(post("/api/v1/plans"), """
                    {"planName":"Giảm cân 2 ngày","dayStart":"2026-12-21","dayEnd":"2026-12-22"}
                    """))).andExpect(jsonPath("$.visibility").value("PRIVATE"))
                    .andExpect(jsonPath("$.mine").value(true))
                    .andExpect(jsonPath("$.owner.id").value(anId))
                    .andReturn().getResponse().getContentAsString(), "$.id");
          day = JsonPath.read(mockMvc.perform(as(an, get("/api/v1/plans/" + plan + "/days"))).andReturn().getResponse()
                    .getContentAsString(), "$[0].id");
          String food = JsonPath.read(mockMvc.perform(as(an, json(post("/api/v1/foods"), """
                    {"nameFood":"Salad","typeFood":"Món phụ","ration":1,"calo":200,"mainMaterial":"Rau"}
                    """))).andReturn().getResponse().getContentAsString(), "$.id");
          String day1 = JsonPath.read(mockMvc.perform(as(an, json(post("/api/v1/plans/" + plan + "/days/" + day + "/items"),
                    "{\"kind\":\"MEAL\",\"refId\":\"" + food + "\"}"))).andReturn().getResponse().getContentAsString(),
                    "$.items[0].id");
          mockMvc.perform(as(an, json(patch("/api/v1/plans/" + plan + "/days/" + day + "/items/" + day1), """
                    {"done":true}
                    """))).andExpect(status().isOk());
          mockMvc.perform(as(an, json(put("/api/v1/plans/" + plan + "/days/" + day), """
                    {"note":"Mệt"}
                    """))).andExpect(status().isOk());
     }

     @Test
     void privatePlanIs404ForOthers() throws Exception {
          mockMvc.perform(as(fan, get("/api/v1/plans/" + plan))).andExpect(status().isNotFound());
          mockMvc.perform(as(fan, get("/api/v1/plans/" + plan + "/days"))).andExpect(status().isNotFound());
          mockMvc.perform(as(fan, json(post("/api/v1/plans/" + plan + "/duplicate"), "{\"dayStart\":\"2027-01-01\"}")))
                    .andExpect(status().isNotFound());
          mockMvc.perform(as(fan, get("/api/v1/users/" + anId + "/plans"))).andExpect(jsonPath("$.totalItems").value(0));
     }

     @Test
     void followersPlanIsReadOnlyForFollowersWithoutProgress() throws Exception {
          visibility("FOLLOWERS");
          mockMvc.perform(as(fan, get("/api/v1/plans/" + plan)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.mine").value(false))
                    .andExpect(jsonPath("$.itemCount").value(1))
                    .andExpect(jsonPath("$.doneCount").value(0))
                    .andExpect(jsonPath("$.progress").value(0))
                    .andExpect(jsonPath("$.owner.userName").value("an"));
          mockMvc.perform(as(fan, get("/api/v1/plans/" + plan + "/days")))
                    .andExpect(jsonPath("$[0].note").value(nullValue()))
                    .andExpect(jsonPath("$[0].items[*].done", everyItem(org.hamcrest.Matchers.is(false))))
                    .andExpect(jsonPath("$[0].caloIn").value(0));
          mockMvc.perform(as(an, get("/api/v1/plans/" + plan + "/days")))
                    .andExpect(jsonPath("$[0].note").value("Mệt"))
                    .andExpect(jsonPath("$[0].items[0].done").value(true));
          mockMvc.perform(as(stranger, get("/api/v1/plans/" + plan))).andExpect(status().isNotFound());

          // Read only: no changes by others
          mockMvc.perform(as(fan, json(patch("/api/v1/plans/" + plan), "{\"planName\":\"x\"}")))
                    .andExpect(status().isNotFound());
          mockMvc.perform(as(fan, json(put("/api/v1/plans/" + plan + "/days/" + day), "{\"note\":\"x\"}")))
                    .andExpect(status().isNotFound());
          mockMvc.perform(as(fan, delete("/api/v1/plans/" + plan))).andExpect(status().isNotFound());

          mockMvc.perform(as(fan, get("/api/v1/users/" + anId + "/plans")))
                    .andExpect(jsonPath("$.items[*].id", contains(plan)));
          mockMvc.perform(as(stranger, get("/api/v1/users/" + anId + "/plans")))
                    .andExpect(jsonPath("$.items", hasSize(0)));
          mockMvc.perform(as(fan, get("/api/v1/users/" + anId + "/profile"))).andExpect(jsonPath("$.counts.plans").value(1));
     }

     @Test
     void copyingSomeoneElsesPlanMakesAPrivateCopyAndCountsIt() throws Exception {
          visibility("PUBLIC");
          mockMvc.perform(as(stranger, json(post("/api/v1/plans/" + plan + "/duplicate"), """
                    {"dayStart":"2027-01-05"}
                    """)))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.mine").value(true))
                    .andExpect(jsonPath("$.visibility").value("PRIVATE"))
                    .andExpect(jsonPath("$.itemCount").value(1))
                    .andExpect(jsonPath("$.doneCount").value(0))
                    .andExpect(jsonPath("$.dayEnd").value("2027-01-06"))
                    .andExpect(jsonPath("$.copiedFrom.planId").value(plan))
                    .andExpect(jsonPath("$.copiedFrom.owner.id").value(anId))
                    .andExpect(jsonPath("$.copyCount").value(0));
          mockMvc.perform(as(an, get("/api/v1/plans/" + plan))).andExpect(jsonPath("$.copyCount").value(1));

          // Duplicating your own plan is not a "copy" by someone else.
          mockMvc.perform(as(an, json(post("/api/v1/plans/" + plan + "/duplicate"), "{\"dayStart\":\"2027-02-01\"}")))
                    .andExpect(jsonPath("$.copiedFrom").value(nullValue()));
          mockMvc.perform(as(an, get("/api/v1/plans/" + plan))).andExpect(jsonPath("$.copyCount").value(1));
     }

     @Test
     void ownerChangesVisibilityAndSeesFullProgress() throws Exception {
          mockMvc.perform(as(an, json(patch("/api/v1/plans/" + plan), "{\"visibility\":\"PUBLIC\"}")))
                    .andExpect(jsonPath("$.visibility").value("PUBLIC"))
                    .andExpect(jsonPath("$.doneCount").value(1))
                    .andExpect(jsonPath("$.progress").value(100));
          mockMvc.perform(as(an, get("/api/v1/plans"))).andExpect(jsonPath("$[0].visibility").value("PUBLIC"));
          mockMvc.perform(as(stranger, get("/api/v1/plans/" + plan))).andExpect(status().isOk());
     }

     private void visibility(String value) throws Exception {
          mockMvc.perform(as(an, json(patch("/api/v1/plans/" + plan), "{\"visibility\":\"" + value + "\"}")))
                    .andExpect(status().isOk());
     }
}
