package com.titfitness.it;

import static org.awaitility.Awaitility.await;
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

import java.time.Duration;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.mongodb.core.query.Query;

import com.jayway.jsonpath.JsonPath;
import com.titfitness.notification.Notification;
import com.titfitness.support.IntegrationTest;

/** Notifications made from follows, likes and plan copies, read state and duplicates. */
class NotificationIntegrationTest extends IntegrationTest {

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
     void followLikeAndCopyNotifyTheOwnerOnce() throws Exception {
          mockMvc.perform(as(binh, put("/api/v1/users/" + anId + "/follow")));
          String pho = JsonPath.read(mockMvc.perform(as(an, json(post("/api/v1/foods"), """
                    {"nameFood":"Phở bò","typeFood":"Món chính","ration":1,"calo":450,"mainMaterial":"Bánh phở"}
                    """))).andReturn().getResponse().getContentAsString(), "$.id");
          // like, unlike, like again within the hour: one notification
          mockMvc.perform(as(binh, put("/api/v1/foods/" + pho + "/like")));
          mockMvc.perform(as(binh, delete("/api/v1/foods/" + pho + "/like")));
          mockMvc.perform(as(binh, put("/api/v1/foods/" + pho + "/like")));
          // liking your own food notifies nobody; saving is not a like
          mockMvc.perform(as(an, put("/api/v1/foods/" + pho + "/like")));
          mockMvc.perform(as(binh, put("/api/v1/foods/" + pho + "/save")));
          String plan = JsonPath.read(mockMvc.perform(as(an, json(post("/api/v1/plans"), """
                    {"planName":"Tuần sạch","dayStart":"2026-12-21","dayEnd":"2026-12-22","visibility":"PUBLIC"}
                    """))).andReturn().getResponse().getContentAsString(), "$.id");
          mockMvc.perform(as(binh, json(post("/api/v1/plans/" + plan + "/duplicate"), "{\"dayStart\":\"2027-01-01\"}")))
                    .andExpect(status().isCreated());

          awaitCount(3);
          mockMvc.perform(as(an, get("/api/v1/notifications")))
                    .andExpect(jsonPath("$.items[*].type", contains("PLAN_COPIED", "LIKE_FOOD", "FOLLOW")))
                    .andExpect(jsonPath("$.items[0].target.type").value("PLAN"))
                    .andExpect(jsonPath("$.items[0].target.title").value("Tuần sạch"))
                    .andExpect(jsonPath("$.items[1].target.id").value(pho))
                    .andExpect(jsonPath("$.items[1].target.title").value("Phở bò"))
                    .andExpect(jsonPath("$.items[2].target").value(nullValue()))
                    .andExpect(jsonPath("$.items[2].actor.userName").value("binh"))
                    .andExpect(jsonPath("$.items[*].read", contains(false, false, false)));
          mockMvc.perform(as(an, get("/api/v1/notifications/unread-count"))).andExpect(jsonPath("$.count").value(3));
          mockMvc.perform(as(binh, get("/api/v1/notifications"))).andExpect(jsonPath("$.items", hasSize(0)));
     }

     @Test
     void markReadByIdOrAll() throws Exception {
          Tokens chi = register("Chi", "chi@example.com");
          mockMvc.perform(as(binh, put("/api/v1/users/" + anId + "/follow")));
          mockMvc.perform(as(chi, put("/api/v1/users/" + anId + "/follow")));
          awaitCount(2);
          String first = JsonPath.read(mockMvc.perform(as(an, get("/api/v1/notifications").param("size", "1")))
                    .andExpect(jsonPath("$.hasNext").value(true))
                    .andReturn().getResponse().getContentAsString(), "$.items[0].id");

          // Someone else's ids are ignored.
          mockMvc.perform(as(binh, json(post("/api/v1/notifications/read"), "{\"ids\":[\"" + first + "\"]}")))
                    .andExpect(status().isNoContent());
          mockMvc.perform(as(an, get("/api/v1/notifications/unread-count"))).andExpect(jsonPath("$.count").value(2));

          mockMvc.perform(as(an, json(post("/api/v1/notifications/read"), "{\"ids\":[\"" + first + "\"]}")))
                    .andExpect(status().isNoContent());
          mockMvc.perform(as(an, get("/api/v1/notifications/unread-count"))).andExpect(jsonPath("$.count").value(1));
          mockMvc.perform(as(an, post("/api/v1/notifications/read"))).andExpect(status().isNoContent());
          mockMvc.perform(as(an, get("/api/v1/notifications/unread-count"))).andExpect(jsonPath("$.count").value(0));
     }

     @Test
     void followRequestAndAcceptanceNotifyBothSides() throws Exception {
          mockMvc.perform(as(an, json(put("/api/v1/users/me/privacy"), """
                    {"privateAccount":true,"defaultVisibility":{"food":"PUBLIC","exercise":"PUBLIC","plan":"PRIVATE"},
                     "showFollowLists":true,"showBody":false}
                    """)));
          mockMvc.perform(as(binh, put("/api/v1/users/" + anId + "/follow")))
                    .andExpect(jsonPath("$.followState").value("PENDING"));
          String binhId = JsonPath.read(mockMvc.perform(as(binh, get("/api/v1/users/me"))).andReturn().getResponse()
                    .getContentAsString(), "$.id");
          mockMvc.perform(as(an, put("/api/v1/users/me/follow-requests/" + binhId))).andExpect(status().isNoContent());
          awaitCount(2);
          mockMvc.perform(as(an, get("/api/v1/notifications")))
                    .andExpect(jsonPath("$.items[*].type", contains("FOLLOW_REQUEST")));
          mockMvc.perform(as(binh, get("/api/v1/notifications")))
                    .andExpect(jsonPath("$.items[*].type", contains("FOLLOW_ACCEPTED")))
                    .andExpect(jsonPath("$.items[0].actor.id").value(anId));
     }

     @Test
     void otherPlanChangesMakeNoNotification() throws Exception {
          String plan = JsonPath.read(mockMvc.perform(as(an, json(post("/api/v1/plans"), """
                    {"planName":"Của tôi","dayStart":"2026-12-21","dayEnd":"2026-12-21"}
                    """))).andReturn().getResponse().getContentAsString(), "$.id");
          mockMvc.perform(as(an, json(patch("/api/v1/plans/" + plan), "{\"visibility\":\"PUBLIC\"}")));
          mockMvc.perform(as(an, json(post("/api/v1/plans/" + plan + "/duplicate"), "{\"dayStart\":\"2027-01-01\"}")));
          Thread.sleep(300);
          mockMvc.perform(as(an, get("/api/v1/notifications/unread-count"))).andExpect(jsonPath("$.count").value(0));
     }

     private void awaitCount(long expected) {
          await().atMost(Duration.ofSeconds(5)).until(() -> mongoTemplate.count(new Query(), Notification.class) == expected);
     }
}
