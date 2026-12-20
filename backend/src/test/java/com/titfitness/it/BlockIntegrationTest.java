package com.titfitness.it;

import static org.hamcrest.Matchers.contains;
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

/** Blocking: follows removed, profile and content hidden from the blocked user, lists filtered; follow requests. */
class BlockIntegrationTest extends IntegrationTest {

     private Tokens an;
     private Tokens troll;
     private Tokens chi;
     private String anId;
     private String trollId;
     private String chiId;

     @BeforeEach
     void users() throws Exception {
          an = register("An", "an@example.com");
          troll = register("Troll", "troll@example.com");
          chi = register("Chi", "chi@example.com");
          anId = id(an);
          trollId = id(troll);
          chiId = id(chi);
     }

     @Test
     void blockRemovesFollowsBothWaysAndHidesEverything() throws Exception {
          mockMvc.perform(as(troll, put("/api/v1/users/" + anId + "/follow")));
          mockMvc.perform(as(an, put("/api/v1/users/" + trollId + "/follow")));
          mockMvc.perform(as(chi, put("/api/v1/users/" + anId + "/follow")));
          mockMvc.perform(as(chi, put("/api/v1/users/" + trollId + "/follow")));
          String pho = JsonPath.read(mockMvc.perform(as(an, json(post("/api/v1/foods"), """
                    {"nameFood":"Phở","typeFood":"Món chính","ration":1,"calo":450,"mainMaterial":"Bánh phở"}
                    """))).andReturn().getResponse().getContentAsString(), "$.id");

          mockMvc.perform(as(an, put("/api/v1/users/" + trollId + "/block"))).andExpect(status().isNoContent());
          mockMvc.perform(as(an, put("/api/v1/users/" + trollId + "/block"))).andExpect(status().isNoContent());

          mockMvc.perform(as(an, get("/api/v1/users/me/profile")))
                    .andExpect(jsonPath("$.counts.followers").value(1))
                    .andExpect(jsonPath("$.counts.following").value(0));
          mockMvc.perform(as(an, get("/api/v1/users/" + trollId + "/profile")))
                    .andExpect(jsonPath("$.relationship.blocked").value(true))
                    .andExpect(jsonPath("$.relationship.followState").value("NONE"));

          // The blocked user sees nothing and can't follow again.
          mockMvc.perform(as(troll, get("/api/v1/users/" + anId + "/profile"))).andExpect(status().isNotFound());
          mockMvc.perform(as(troll, put("/api/v1/users/" + anId + "/follow"))).andExpect(status().isNotFound());
          mockMvc.perform(as(troll, get("/api/v1/foods/" + pho))).andExpect(status().isNotFound());
          mockMvc.perform(as(troll, get("/api/v1/foods"))).andExpect(jsonPath("$.totalItems").value(0));
          mockMvc.perform(as(troll, get("/api/v1/users/" + anId + "/followers"))).andExpect(status().isNotFound());
          mockMvc.perform(as(an, put("/api/v1/users/" + trollId + "/follow"))).andExpect(status().isBadRequest());

          // Lists and suggestions leave blocked accounts out, for both sides.
          mockMvc.perform(as(troll, get("/api/v1/users/" + chiId + "/following")))
                    .andExpect(jsonPath("$.items[*].userName", contains("troll")));
          mockMvc.perform(as(an, get("/api/v1/users/" + chiId + "/following")))
                    .andExpect(jsonPath("$.items[*].userName", contains("an")));
          mockMvc.perform(as(an, get("/api/v1/users/suggestions")))
                    .andExpect(jsonPath("$[*].userName", contains("chi")));

          mockMvc.perform(as(an, get("/api/v1/users/me/blocks")))
                    .andExpect(jsonPath("$.items[*].userName", contains("troll")));
          mockMvc.perform(as(an, delete("/api/v1/users/" + trollId + "/block"))).andExpect(status().isNoContent());
          mockMvc.perform(as(troll, get("/api/v1/users/" + anId + "/profile"))).andExpect(status().isOk());
          mockMvc.perform(as(an, get("/api/v1/users/me/blocks"))).andExpect(jsonPath("$.items", hasSize(0)));
     }

     @Test
     void cannotBlockYourself() throws Exception {
          mockMvc.perform(as(an, put("/api/v1/users/" + anId + "/block"))).andExpect(status().isBadRequest());
          mockMvc.perform(as(an, put("/api/v1/users/6765a1b2c3d4e5f601234567/block"))).andExpect(status().isNotFound());
     }

     @Test
     void followRequestsAreAcceptedOrDeclined() throws Exception {
          mockMvc.perform(as(an, json(put("/api/v1/users/me/privacy"), """
                    {"privateAccount":true,"defaultVisibility":{"food":"PUBLIC","exercise":"PUBLIC","plan":"PRIVATE"},
                     "showFollowLists":true,"showBody":false}
                    """)));
          mockMvc.perform(as(troll, put("/api/v1/users/" + anId + "/follow")));
          mockMvc.perform(as(chi, put("/api/v1/users/" + anId + "/follow")));
          mockMvc.perform(as(an, get("/api/v1/users/me/follow-requests")))
                    .andExpect(jsonPath("$.items[*].userName", contains("chi", "troll")));

          mockMvc.perform(as(an, put("/api/v1/users/me/follow-requests/" + chiId))).andExpect(status().isNoContent());
          mockMvc.perform(as(an, put("/api/v1/users/me/follow-requests/" + chiId))).andExpect(status().isNotFound());
          mockMvc.perform(as(an, delete("/api/v1/users/me/follow-requests/" + trollId))).andExpect(status().isNoContent());

          mockMvc.perform(as(an, get("/api/v1/users/me/follow-requests"))).andExpect(jsonPath("$.items", hasSize(0)));
          mockMvc.perform(as(chi, get("/api/v1/users/" + anId + "/profile")))
                    .andExpect(jsonPath("$.relationship.followState").value("FOLLOWING"))
                    .andExpect(jsonPath("$.canView.foods").value(true))
                    .andExpect(jsonPath("$.counts.followers").value(1));
          mockMvc.perform(as(troll, get("/api/v1/users/" + anId + "/profile")))
                    .andExpect(jsonPath("$.relationship.followState").value("NONE"));
     }

     private String id(Tokens user) throws Exception {
          return JsonPath.read(mockMvc.perform(as(user, get("/api/v1/users/me"))).andReturn().getResponse()
                    .getContentAsString(), "$.id");
     }
}
