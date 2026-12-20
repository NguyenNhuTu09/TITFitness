package com.titfitness.it;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import com.jayway.jsonpath.JsonPath;
import com.titfitness.social.follow.Follow;
import com.titfitness.social.follow.FollowService;
import com.titfitness.support.IntegrationTest;

/** Follow / unfollow, counters under concurrency, follow lists with cursor paging and privacy. */
class FollowIntegrationTest extends IntegrationTest {

     @Autowired
     private FollowService followService;

     private Tokens an;
     private Tokens binh;
     private Tokens chi;
     private String anId;
     private String binhId;
     private String chiId;

     @BeforeEach
     void users() throws Exception {
          an = register("An", "an@example.com");
          binh = register("Binh", "binh@example.com");
          chi = register("Chi", "chi@example.com");
          anId = id(an);
          binhId = id(binh);
          chiId = id(chi);
     }

     @Test
     void followIsIdempotentAndMovesBothCounters() throws Exception {
          mockMvc.perform(as(an, put("/api/v1/users/" + binhId + "/follow")))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.followState").value("FOLLOWING"))
                    .andExpect(jsonPath("$.followerCount").value(1));
          mockMvc.perform(as(an, put("/api/v1/users/" + binhId + "/follow")))
                    .andExpect(jsonPath("$.followState").value("FOLLOWING"))
                    .andExpect(jsonPath("$.followerCount").value(1));

          mockMvc.perform(as(an, get("/api/v1/users/" + anId + "/profile")))
                    .andExpect(jsonPath("$.counts.following").value(1))
                    .andExpect(jsonPath("$.counts.followers").value(0));
          mockMvc.perform(as(binh, get("/api/v1/users/" + anId + "/profile")))
                    .andExpect(jsonPath("$.relationship.followsYou").value(true))
                    .andExpect(jsonPath("$.relationship.followState").value("NONE"));

          mockMvc.perform(as(an, delete("/api/v1/users/" + binhId + "/follow")))
                    .andExpect(jsonPath("$.followState").value("NONE"))
                    .andExpect(jsonPath("$.followerCount").value(0));
          mockMvc.perform(as(an, delete("/api/v1/users/" + binhId + "/follow")))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.followerCount").value(0));
          mockMvc.perform(as(an, get("/api/v1/users/me/profile")))
                    .andExpect(jsonPath("$.counts.following").value(0));
     }

     @Test
     void cannotFollowYourselfOrSomeoneWhoDoesNotExist() throws Exception {
          mockMvc.perform(as(an, put("/api/v1/users/" + anId + "/follow"))).andExpect(status().isBadRequest());
          mockMvc.perform(as(an, put("/api/v1/users/6765a1b2c3d4e5f601234567/follow"))).andExpect(status().isNotFound());
          mockMvc.perform(put("/api/v1/users/" + binhId + "/follow")).andExpect(status().isUnauthorized());
     }

     @Test
     void twentyConcurrentFollowsCountOnce() throws Exception {
          ExecutorService pool = Executors.newFixedThreadPool(20);
          try {
               List<Callable<Object>> calls = new ArrayList<>();
               for (int i = 0; i < 20; i++) {
                    calls.add(() -> followService.follow(anId, binhId));
               }
               for (Future<Object> result : pool.invokeAll(calls)) {
                    result.get();
               }
               List<Callable<Object>> undo = new ArrayList<>();
               for (int i = 0; i < 20; i++) {
                    undo.add(() -> followService.unfollow(chiId, binhId)); // nothing to undo: must not go below 0
               }
               for (Future<Object> result : pool.invokeAll(undo)) {
                    result.get();
               }
          } finally {
               pool.shutdown();
          }
          assertThat(mongoTemplate.count(new org.springframework.data.mongodb.core.query.Query(), Follow.class)).isEqualTo(1);
          mockMvc.perform(as(chi, get("/api/v1/users/" + binhId + "/profile")))
                    .andExpect(jsonPath("$.counts.followers").value(1));
          mockMvc.perform(as(chi, get("/api/v1/users/" + anId + "/profile")))
                    .andExpect(jsonPath("$.counts.following").value(1));
     }

     @Test
     void privateAccountGetsARequestThatDoesNotCount() throws Exception {
          makePrivate(binh);
          mockMvc.perform(as(an, put("/api/v1/users/" + binhId + "/follow")))
                    .andExpect(jsonPath("$.followState").value("PENDING"))
                    .andExpect(jsonPath("$.followerCount").value(0));
          mockMvc.perform(as(an, get("/api/v1/users/" + binhId + "/profile")))
                    .andExpect(jsonPath("$.privateAccount").value(true))
                    .andExpect(jsonPath("$.relationship.followState").value("PENDING"))
                    .andExpect(jsonPath("$.canView.foods").value(false))
                    .andExpect(jsonPath("$.canView.followLists").value(false));
          mockMvc.perform(as(an, get("/api/v1/users/" + binhId + "/followers"))).andExpect(status().isForbidden());
          // Cancelling the request
          mockMvc.perform(as(an, delete("/api/v1/users/" + binhId + "/follow")))
                    .andExpect(jsonPath("$.followState").value("NONE"));
          mockMvc.perform(as(binh, get("/api/v1/users/me/profile")))
                    .andExpect(jsonPath("$.counts.followers").value(0));
     }

     @Test
     void followersAreListedNewestFirstWithCursorPaging() throws Exception {
          List<Tokens> fans = new ArrayList<>(List.of(an, chi));
          for (int i = 0; i < 3; i++) {
               fans.add(register("Fan" + i, "fan" + i + "@example.com"));
          }
          for (Tokens fan : fans) {
               mockMvc.perform(as(fan, put("/api/v1/users/" + binhId + "/follow"))).andExpect(status().isOk());
          }
          mockMvc.perform(as(an, put("/api/v1/users/" + chiId + "/follow")));

          String first = mockMvc.perform(as(an, get("/api/v1/users/" + binhId + "/followers").param("size", "2")))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.items[*].userName", contains("fan2", "fan1")))
                    .andExpect(jsonPath("$.hasNext").value(true))
                    .andReturn().getResponse().getContentAsString();
          String second = mockMvc.perform(as(an, get("/api/v1/users/" + binhId + "/followers").param("size", "2")
                    .param("cursor", (String) JsonPath.read(first, "$.nextCursor"))))
                    .andExpect(jsonPath("$.items[*].userName", contains("fan0", "chi")))
                    .andReturn().getResponse().getContentAsString();
          mockMvc.perform(as(an, get("/api/v1/users/" + binhId + "/followers").param("size", "2")
                    .param("cursor", (String) JsonPath.read(second, "$.nextCursor"))))
                    .andExpect(jsonPath("$.items[*].userName", contains("an")))
                    .andExpect(jsonPath("$.hasNext").value(false))
                    .andExpect(content().string(org.hamcrest.Matchers.containsString("\"nextCursor\":null")));

          // Cards tell the viewer's own relationship to each listed user.
          mockMvc.perform(as(an, get("/api/v1/users/" + binhId + "/followers").param("q", "CHI")))
                    .andExpect(jsonPath("$.items", hasSize(1)))
                    .andExpect(jsonPath("$.items[0].followState").value("FOLLOWING"))
                    .andExpect(jsonPath("$.items[0].followsYou").value(false))
                    .andExpect(jsonPath("$.items[0].followerCount").value(1));
          mockMvc.perform(as(chi, get("/api/v1/users/" + chiId + "/followers")))
                    .andExpect(jsonPath("$.items[0].userName").value("an"))
                    .andExpect(jsonPath("$.items[0].followsYou").value(true))
                    .andExpect(jsonPath("$.items[0].followState").value("NONE"));
          mockMvc.perform(as(chi, get("/api/v1/users/" + anId + "/following")))
                    .andExpect(jsonPath("$.items[*].userName", contains("chi", "binh")));
     }

     @Test
     void badCursorOrSizeIs400() throws Exception {
          mockMvc.perform(as(an, get("/api/v1/users/" + binhId + "/followers").param("cursor", "nope")))
                    .andExpect(status().isBadRequest());
          mockMvc.perform(as(an, get("/api/v1/users/" + binhId + "/followers").param("size", "51")))
                    .andExpect(status().isBadRequest());
     }

     @Test
     void hiddenListsAre403ExceptForTheOwner() throws Exception {
          mockMvc.perform(as(binh, json(put("/api/v1/users/me/privacy"), """
                    {"privateAccount":false,"defaultVisibility":{"food":"PUBLIC","exercise":"PUBLIC","plan":"PRIVATE"},
                     "showFollowLists":false,"showBody":false}
                    """))).andExpect(status().isOk());
          mockMvc.perform(as(an, get("/api/v1/users/" + binhId + "/following"))).andExpect(status().isForbidden());
          mockMvc.perform(as(binh, get("/api/v1/users/" + binhId + "/following"))).andExpect(status().isOk());
          mockMvc.perform(as(an, get("/api/v1/users/" + binhId + "/profile")))
                    .andExpect(jsonPath("$.canView.followLists").value(false))
                    .andExpect(jsonPath("$.canView.foods").value(true));
     }

     @Test
     void removingAFollowerUpdatesBothCounters() throws Exception {
          mockMvc.perform(as(an, put("/api/v1/users/" + binhId + "/follow")));
          mockMvc.perform(as(binh, delete("/api/v1/users/me/followers/" + anId))).andExpect(status().isNoContent());
          mockMvc.perform(as(binh, delete("/api/v1/users/me/followers/" + anId))).andExpect(status().isNoContent());
          mockMvc.perform(as(binh, get("/api/v1/users/me/profile")))
                    .andExpect(jsonPath("$.counts.followers").value(0));
          mockMvc.perform(as(an, get("/api/v1/users/me/profile")))
                    .andExpect(jsonPath("$.counts.following").value(0));
     }

     private void makePrivate(Tokens user) throws Exception {
          mockMvc.perform(as(user, json(put("/api/v1/users/me/privacy"), """
                    {"privateAccount":true,"defaultVisibility":{"food":"PUBLIC","exercise":"PUBLIC","plan":"PRIVATE"},
                     "showFollowLists":true,"showBody":false}
                    """))).andExpect(status().isOk());
     }

     private String id(Tokens user) throws Exception {
          return JsonPath.read(mockMvc.perform(as(user, get("/api/v1/users/me"))).andReturn().getResponse()
                    .getContentAsString(), "$.id");
     }
}
