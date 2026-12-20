package com.titfitness.it;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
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
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.mongodb.core.query.Query;

import com.jayway.jsonpath.JsonPath;
import com.titfitness.social.feed.Activity;
import com.titfitness.social.feed.ActivityService;
import com.titfitness.support.IntegrationTest;

/** Feed of followed accounts, explore plans and follow suggestions. */
class FeedIntegrationTest extends IntegrationTest {

     @Autowired
     private ActivityService activityService;

     private Tokens an;
     private Tokens binh;
     private Tokens me;
     private String anId;
     private String binhId;

     @BeforeEach
     void users() throws Exception {
          an = register("An", "an@example.com");
          binh = register("Binh", "binh@example.com");
          me = register("Me", "me@example.com");
          anId = id(an);
          binhId = id(binh);
     }

     @Test
     void feedShowsWhatFollowedAccountsShareNewestFirst() throws Exception {
          follow(me, anId);
          String pho = food(an, "Phở", "PUBLIC");
          food(an, "Bún riêng", "PRIVATE");
          food(binh, "Không theo dõi", "PUBLIC");
          String squat = JsonPath.read(mockMvc.perform(as(an, json(post("/api/v1/exercises"), """
                    {"nameExer":"Squat","typeExer":"Sức mạnh","calo":150,"time":15,"visibility":"FOLLOWERS"}
                    """))).andReturn().getResponse().getContentAsString(), "$.id");
          String plan = plan(an, "Kế hoạch riêng");

          mockMvc.perform(as(me, get("/api/v1/feed")))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.items[*].type", contains("EXERCISE", "FOOD")))
                    .andExpect(jsonPath("$.items[0].exercise.id").value(squat))
                    .andExpect(jsonPath("$.items[0].food").value(nullValue()))
                    .andExpect(jsonPath("$.items[0].author.id").value(anId))
                    .andExpect(jsonPath("$.items[1].food.id").value(pho))
                    .andExpect(jsonPath("$.hasNext").value(false));

          // A plan enters the feed when it is shared, at that time.
          mockMvc.perform(as(an, json(patch("/api/v1/plans/" + plan), "{\"visibility\":\"FOLLOWERS\"}")));
          mockMvc.perform(as(me, get("/api/v1/feed")))
                    .andExpect(jsonPath("$.items[0].type").value("PLAN"))
                    .andExpect(jsonPath("$.items[0].plan.id").value(plan))
                    .andExpect(jsonPath("$.items[0].plan.mine").value(false));
          mockMvc.perform(as(me, get("/api/v1/feed").param("type", "FOOD")))
                    .andExpect(jsonPath("$.items[*].food.id", contains(pho)));

          // Making it private or deleting it takes it out again.
          mockMvc.perform(as(an, json(patch("/api/v1/plans/" + plan), "{\"visibility\":\"PRIVATE\"}")));
          mockMvc.perform(as(an, delete("/api/v1/foods/" + pho))).andExpect(status().isNoContent());
          mockMvc.perform(as(me, get("/api/v1/feed"))).andExpect(jsonPath("$.items[*].type", contains("EXERCISE")));

          // Unfollowing empties it.
          mockMvc.perform(as(me, delete("/api/v1/users/" + anId + "/follow")));
          mockMvc.perform(as(me, get("/api/v1/feed"))).andExpect(jsonPath("$.items", hasSize(0)));
     }

     @Test
     void feedPagesByCursor() throws Exception {
          follow(me, anId);
          for (int i = 0; i < 5; i++) {
               food(an, "Món " + i, "PUBLIC");
          }
          String first = mockMvc.perform(as(me, get("/api/v1/feed").param("size", "3")))
                    .andExpect(jsonPath("$.items[*].food.nameFood", contains("Món 4", "Món 3", "Món 2")))
                    .andReturn().getResponse().getContentAsString();
          mockMvc.perform(as(me, get("/api/v1/feed").param("size", "3")
                    .param("cursor", (String) JsonPath.read(first, "$.nextCursor"))))
                    .andExpect(jsonPath("$.items[*].food.nameFood", contains("Món 1", "Món 0")))
                    .andExpect(jsonPath("$.hasNext").value(false));
          mockMvc.perform(as(me, get("/api/v1/feed").param("type", "SOUP"))).andExpect(status().isBadRequest());
     }

     @Test
     void explorePlansListsPublicPlansByCopiesOrDate() throws Exception {
          String popular = plan(an, "Phổ biến");
          String recent = plan(binh, "Mới nhất");
          plan(binh, "Riêng tư");
          for (String id : new String[] { popular, recent }) {
               mockMvc.perform(as(id.equals(popular) ? an : binh,
                         json(patch("/api/v1/plans/" + id), "{\"visibility\":\"PUBLIC\"}"))).andExpect(status().isOk());
          }
          mockMvc.perform(as(me, json(post("/api/v1/plans/" + popular + "/duplicate"), "{\"dayStart\":\"2027-03-01\"}")))
                    .andExpect(status().isCreated());

          mockMvc.perform(as(me, get("/api/v1/explore/plans")))
                    .andExpect(jsonPath("$.items[*].planName", contains("Phổ biến", "Mới nhất")))
                    .andExpect(jsonPath("$.items[0].copyCount").value(1))
                    .andExpect(jsonPath("$.totalItems").value(2));
          mockMvc.perform(as(me, get("/api/v1/explore/plans").param("sort", "NEWEST")))
                    .andExpect(jsonPath("$.items[*].planName", contains("Mới nhất", "Phổ biến")));
     }

     @Test
     void suggestionsPutTheSameGoalFirstAndSkipFollowedAccounts() throws Exception {
          Tokens chi = register("Chi", "chi@example.com");
          goal(me, "GAIN_MUSCLE");
          goal(binh, "GAIN_MUSCLE");
          goal(an, "LOSE_WEIGHT");
          follow(chi, anId);
          follow(binh, anId);

          mockMvc.perform(as(me, get("/api/v1/users/suggestions")))
                    .andExpect(jsonPath("$[*].userName", contains("binh", "an", "chi")));
          follow(me, binhId);
          mockMvc.perform(as(me, get("/api/v1/users/suggestions").param("size", "1")))
                    .andExpect(jsonPath("$[*].userName", contains("an")))
                    .andExpect(jsonPath("$[0].followerCount").value(2));
          mockMvc.perform(get("/api/v1/users/suggestions")).andExpect(status().isUnauthorized());
          mockMvc.perform(as(me, get("/api/v1/users/suggestions").param("size", "21"))).andExpect(status().isBadRequest());
     }

     @Test
     void rebuildRecreatesActivitiesFromContent() throws Exception {
          food(an, "Phở", "PUBLIC");
          food(an, "Bún", "PRIVATE");
          plan(an, "Riêng");
          mongoTemplate.remove(new Query(), Activity.class);
          assertThat(activityService.rebuild()).isEqualTo(1);
          follow(me, anId);
          mockMvc.perform(as(me, get("/api/v1/feed"))).andExpect(jsonPath("$.items[*].food.nameFood", contains("Phở")));
     }

     private void follow(Tokens who, String userId) throws Exception {
          mockMvc.perform(as(who, put("/api/v1/users/" + userId + "/follow"))).andExpect(status().isOk());
     }

     private void goal(Tokens who, String goal) throws Exception {
          mockMvc.perform(as(who, json(put("/api/v1/users/me/body"), "{\"goal\":\"" + goal + "\"}")))
                    .andExpect(status().isOk());
     }

     private String food(Tokens user, String name, String visibility) throws Exception {
          return JsonPath.read(mockMvc.perform(as(user, json(post("/api/v1/foods"), """
                    {"nameFood":"%s","typeFood":"Món chính","ration":1,"calo":400,"mainMaterial":"Gạo","visibility":"%s"}
                    """.formatted(name, visibility)))).andExpect(status().isCreated())
                    .andReturn().getResponse().getContentAsString(), "$.id");
     }

     private String plan(Tokens user, String name) throws Exception {
          return JsonPath.read(mockMvc.perform(as(user, json(post("/api/v1/plans"), """
                    {"planName":"%s","dayStart":"2026-12-21","dayEnd":"2026-12-23"}
                    """.formatted(name)))).andExpect(status().isCreated())
                    .andReturn().getResponse().getContentAsString(), "$.id");
     }

     private String id(Tokens user) throws Exception {
          return JsonPath.read(mockMvc.perform(as(user, get("/api/v1/users/me"))).andReturn().getResponse()
                    .getContentAsString(), "$.id");
     }
}
