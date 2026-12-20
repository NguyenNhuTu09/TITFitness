package com.titfitness.it;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;

import com.jayway.jsonpath.JsonPath;
import com.titfitness.social.StatsReconciler;
import com.titfitness.support.IntegrationTest;
import com.titfitness.user.User;

/** Profile page data: bio, privacy settings, likes received, body data and the nightly counter repair. */
class SocialProfileIntegrationTest extends IntegrationTest {

     @Autowired
     private StatsReconciler statsReconciler;

     private Tokens an;
     private Tokens binh;
     private String anId;

     @BeforeEach
     void users() throws Exception {
          an = register("An", "an@example.com");
          binh = register("Binh", "binh@example.com");
          anId = JsonPath.read(mockMvc.perform(as(an, get("/api/v1/users/me"))).andReturn().getResponse()
                    .getContentAsString(), "$.id");
     }

     @Test
     void bioIsEditableAndLimitedTo160Characters() throws Exception {
          mockMvc.perform(as(an, json(patch("/api/v1/users/me"), """
                    {"bio":"Thích chạy bộ buổi sáng"}
                    """)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.bio").value("Thích chạy bộ buổi sáng"));
          mockMvc.perform(as(an, json(patch("/api/v1/users/me"), "{\"bio\":\"" + "x".repeat(161) + "\"}")))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors.bio").exists());
          mockMvc.perform(as(binh, get("/api/v1/users/" + anId + "/profile")))
                    .andExpect(jsonPath("$.bio").value("Thích chạy bộ buổi sáng"))
                    .andExpect(jsonPath("$.userName").value("an"))
                    .andExpect(jsonPath("$.createdAt").exists())
                    .andExpect(jsonPath("$.relationship.self").value(false));
     }

     @Test
     void privacyHasDefaultsAndIsReplacedWhole() throws Exception {
          mockMvc.perform(as(an, get("/api/v1/users/me/privacy")))
                    .andExpect(jsonPath("$.privateAccount").value(false))
                    .andExpect(jsonPath("$.defaultVisibility.food").value("PUBLIC"))
                    .andExpect(jsonPath("$.defaultVisibility.exercise").value("PUBLIC"))
                    .andExpect(jsonPath("$.defaultVisibility.plan").value("PRIVATE"))
                    .andExpect(jsonPath("$.showFollowLists").value(true))
                    .andExpect(jsonPath("$.showBody").value(false));
          mockMvc.perform(as(an, json(put("/api/v1/users/me/privacy"), """
                    {"privateAccount":false,"defaultVisibility":{"food":"FOLLOWERS","exercise":"PUBLIC","plan":"PUBLIC"},
                     "showFollowLists":true,"showBody":true}
                    """)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.defaultVisibility.food").value("FOLLOWERS"));
          mockMvc.perform(as(an, get("/api/v1/users/me/privacy")))
                    .andExpect(jsonPath("$.defaultVisibility.plan").value("PUBLIC"))
                    .andExpect(jsonPath("$.showBody").value(true));
          mockMvc.perform(as(an, json(put("/api/v1/users/me/privacy"), """
                    {"privateAccount":false,"showFollowLists":true}
                    """))).andExpect(status().isBadRequest());
          mockMvc.perform(as(an, json(put("/api/v1/users/me/privacy"), """
                    {"privateAccount":false,"defaultVisibility":{"food":"FRIENDS","exercise":"PUBLIC","plan":"PUBLIC"},
                     "showFollowLists":true,"showBody":true}
                    """))).andExpect(status().isBadRequest());
     }

     @Test
     void bodyIsShownOnlyWhenTheOwnerAllowsIt() throws Exception {
          mockMvc.perform(as(an, json(put("/api/v1/users/me/body"), """
                    {"heightCm":170,"weightKg":65.5,"activityLevel":"MODERATE","goal":"GAIN_MUSCLE"}
                    """))).andExpect(status().isOk());
          mockMvc.perform(as(binh, get("/api/v1/users/" + anId + "/profile")))
                    .andExpect(jsonPath("$.canView.body").value(false))
                    .andExpect(jsonPath("$.body").doesNotExist());
          mockMvc.perform(as(an, get("/api/v1/users/me/profile")))
                    .andExpect(jsonPath("$.relationship.self").value(true))
                    .andExpect(jsonPath("$.canView.body").value(true))
                    .andExpect(jsonPath("$.body.goal").value("GAIN_MUSCLE"));
          mockMvc.perform(as(an, json(put("/api/v1/users/me/privacy"), """
                    {"privateAccount":false,"defaultVisibility":{"food":"PUBLIC","exercise":"PUBLIC","plan":"PRIVATE"},
                     "showFollowLists":true,"showBody":true}
                    """)));
          mockMvc.perform(as(binh, get("/api/v1/users/" + anId + "/profile")))
                    .andExpect(jsonPath("$.body.heightCm").value(170))
                    .andExpect(jsonPath("$.body.weightKg").value(65.5));
     }

     @Test
     void likesReceivedFollowRealChangesOnly() throws Exception {
          String pho = create(an, "/api/v1/foods", """
                    {"nameFood":"Phở bò","typeFood":"Món chính","ration":1,"calo":450,"mainMaterial":"Bánh phở"}
                    """);
          String squat = create(an, "/api/v1/exercises", """
                    {"nameExer":"Squat","typeExer":"Sức mạnh","calo":150,"time":15}
                    """);
          mockMvc.perform(as(binh, put("/api/v1/foods/" + pho + "/like")));
          mockMvc.perform(as(binh, put("/api/v1/foods/" + pho + "/like")));
          mockMvc.perform(as(an, put("/api/v1/exercises/" + squat + "/like")));
          mockMvc.perform(as(binh, put("/api/v1/foods/" + pho + "/save")));
          mockMvc.perform(as(binh, get("/api/v1/users/" + anId + "/profile")))
                    .andExpect(jsonPath("$.counts.likesReceived").value(2))
                    .andExpect(jsonPath("$.counts.foods").value(1))
                    .andExpect(jsonPath("$.counts.exercises").value(1))
                    .andExpect(jsonPath("$.counts.plans").value(0));

          mockMvc.perform(as(binh, delete("/api/v1/foods/" + pho + "/like")));
          mockMvc.perform(as(binh, delete("/api/v1/foods/" + pho + "/like")));
          mockMvc.perform(as(binh, get("/api/v1/users/" + anId + "/profile")))
                    .andExpect(jsonPath("$.counts.likesReceived").value(1));

          mockMvc.perform(as(an, delete("/api/v1/exercises/" + squat))).andExpect(status().isNoContent());
          mockMvc.perform(as(binh, get("/api/v1/users/" + anId + "/profile")))
                    .andExpect(jsonPath("$.counts.likesReceived").value(0));
     }

     @Test
     void reconcilerRepairsDriftedCounters() throws Exception {
          String pho = create(an, "/api/v1/foods", """
                    {"nameFood":"Phở bò","typeFood":"Món chính","ration":1,"calo":450,"mainMaterial":"Bánh phở"}
                    """);
          mockMvc.perform(as(binh, put("/api/v1/foods/" + pho + "/like")));
          mockMvc.perform(as(binh, put("/api/v1/users/" + anId + "/follow")));
          mongoTemplate.updateFirst(Query.query(Criteria.where("_id").is(anId)),
                    new Update().set("stats.followers", 7).set("stats.likesReceived", 9), User.class);

          assertThat(statsReconciler.reconcile()).isEqualTo(1);
          mockMvc.perform(as(an, get("/api/v1/users/me/profile")))
                    .andExpect(jsonPath("$.counts.followers").value(1))
                    .andExpect(jsonPath("$.counts.likesReceived").value(1));
          assertThat(statsReconciler.reconcile()).isZero();
     }

     private String create(Tokens user, String url, String body) throws Exception {
          return JsonPath.read(mockMvc.perform(as(user, json(post(url), body))).andExpect(status().isCreated())
                    .andReturn().getResponse().getContentAsString(), "$.id");
     }
}
