package com.titfitness.it;

import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;

import com.jayway.jsonpath.JsonPath;
import com.titfitness.food.Food;
import com.titfitness.support.IntegrationTest;

/** Visibility of foods and exercises: library, author lists, details, defaults and old documents. */
class VisibilityIntegrationTest extends IntegrationTest {

     private Tokens an;
     private Tokens fan;
     private Tokens stranger;
     private String anId;
     private String pub;
     private String followers;
     private String secret;

     @BeforeEach
     void data() throws Exception {
          an = register("An", "an@example.com");
          fan = register("Fan", "fan@example.com");
          stranger = register("Stranger", "stranger@example.com");
          anId = id(an);
          mockMvc.perform(as(fan, put("/api/v1/users/" + anId + "/follow"))).andExpect(status().isOk());
          pub = food(an, "Phở công khai", "PUBLIC");
          followers = food(an, "Bún cho người theo dõi", "FOLLOWERS");
          secret = food(an, "Cơm riêng", "PRIVATE");
     }

     @Test
     void libraryShowsPublicItemsAndYourOwnOnly() throws Exception {
          mockMvc.perform(as(fan, get("/api/v1/foods")))
                    .andExpect(jsonPath("$.items[*].nameFood", containsInAnyOrder("Phở công khai")))
                    .andExpect(jsonPath("$.totalItems").value(1));
          mockMvc.perform(get("/api/v1/foods")).andExpect(jsonPath("$.totalItems").value(1));
          mockMvc.perform(as(an, get("/api/v1/foods")))
                    .andExpect(jsonPath("$.totalItems").value(3))
                    .andExpect(jsonPath("$.items[?(@.nameFood == 'Cơm riêng')].visibility").value("PRIVATE"));
          mockMvc.perform(as(fan, get("/api/v1/foods/facets"))).andExpect(jsonPath("$.total").value(1));
     }

     @Test
     void authorListAddsFollowersItemsForFollowers() throws Exception {
          mockMvc.perform(as(fan, get("/api/v1/foods").param("author", anId)))
                    .andExpect(jsonPath("$.items[*].nameFood",
                              containsInAnyOrder("Phở công khai", "Bún cho người theo dõi")));
          mockMvc.perform(as(stranger, get("/api/v1/foods").param("author", anId)))
                    .andExpect(jsonPath("$.items[*].nameFood", containsInAnyOrder("Phở công khai")));
          mockMvc.perform(as(an, get("/api/v1/foods").param("author", anId))).andExpect(jsonPath("$.items", hasSize(3)));
          mockMvc.perform(as(fan, get("/api/v1/users/" + anId + "/profile"))).andExpect(jsonPath("$.counts.foods").value(2));
          mockMvc.perform(as(stranger, get("/api/v1/users/" + anId + "/profile")))
                    .andExpect(jsonPath("$.counts.foods").value(1));
     }

     @Test
     void detailsAndReactionsAre404WhenNotVisible() throws Exception {
          mockMvc.perform(as(fan, get("/api/v1/foods/" + followers))).andExpect(status().isOk());
          mockMvc.perform(as(stranger, get("/api/v1/foods/" + followers))).andExpect(status().isNotFound());
          mockMvc.perform(as(fan, get("/api/v1/foods/" + secret))).andExpect(status().isNotFound());
          mockMvc.perform(as(stranger, put("/api/v1/foods/" + secret + "/like"))).andExpect(status().isNotFound());
          mockMvc.perform(as(an, get("/api/v1/foods/" + secret))).andExpect(status().isOk());
     }

     @Test
     void privateItemCannotBeAddedToSomeoneElsesPlan() throws Exception {
          String plan = JsonPath.read(mockMvc.perform(as(stranger, json(post("/api/v1/plans"), """
                    {"planName":"Tuần 1","dayStart":"2026-12-21","dayEnd":"2026-12-21"}
                    """))).andReturn().getResponse().getContentAsString(), "$.id");
          String day = JsonPath.read(mockMvc.perform(as(stranger, get("/api/v1/plans/" + plan + "/days")))
                    .andReturn().getResponse().getContentAsString(), "$[0].id");
          mockMvc.perform(as(stranger, json(post("/api/v1/plans/" + plan + "/days/" + day + "/items"),
                    "{\"kind\":\"MEAL\",\"refId\":\"" + secret + "\"}"))).andExpect(status().isNotFound());
          mockMvc.perform(as(stranger, json(post("/api/v1/plans/" + plan + "/days/" + day + "/items"),
                    "{\"kind\":\"MEAL\",\"refId\":\"" + pub + "\"}"))).andExpect(status().isCreated());
     }

     @Test
     void defaultComesFromPrivacySettingsAndUpdateKeepsIt() throws Exception {
          mockMvc.perform(as(an, json(put("/api/v1/users/me/privacy"), """
                    {"privateAccount":false,"defaultVisibility":{"food":"FOLLOWERS","exercise":"PRIVATE","plan":"PUBLIC"},
                     "showFollowLists":true,"showBody":false}
                    """))).andExpect(status().isOk());
          String bun = food(an, "Bún mặc định", null);
          mockMvc.perform(as(an, get("/api/v1/foods/" + bun))).andExpect(jsonPath("$.visibility").value("FOLLOWERS"));
          mockMvc.perform(as(an, json(put("/api/v1/foods/" + bun), """
                    {"nameFood":"Bún đổi tên","typeFood":"Món chính","ration":1,"calo":400,"mainMaterial":"Bún"}
                    """))).andExpect(jsonPath("$.visibility").value("FOLLOWERS"));
          mockMvc.perform(as(an, json(put("/api/v1/foods/" + bun), """
                    {"nameFood":"Bún đổi tên","typeFood":"Món chính","ration":1,"calo":400,"mainMaterial":"Bún",
                     "visibility":"PUBLIC"}
                    """))).andExpect(jsonPath("$.visibility").value("PUBLIC"));
          mockMvc.perform(as(an, json(post("/api/v1/exercises"), """
                    {"nameExer":"Squat","typeExer":"Sức mạnh","calo":150,"time":15}
                    """))).andExpect(jsonPath("$.visibility").value("PRIVATE"));
     }

     @Test
     void documentsWithoutVisibilityArePublic() throws Exception {
          mongoTemplate.updateFirst(Query.query(Criteria.where("_id").is(pub)), new Update().unset("visibility"),
                    Food.class);
          mockMvc.perform(as(stranger, get("/api/v1/foods/" + pub))).andExpect(jsonPath("$.visibility").value("PUBLIC"));
          mockMvc.perform(as(stranger, get("/api/v1/foods"))).andExpect(jsonPath("$.totalItems").value(1));
     }

     @Test
     void privateAccountListsNothingToNonFollowers() throws Exception {
          mockMvc.perform(as(an, json(put("/api/v1/users/me/privacy"), """
                    {"privateAccount":true,"defaultVisibility":{"food":"PUBLIC","exercise":"PUBLIC","plan":"PRIVATE"},
                     "showFollowLists":true,"showBody":false}
                    """)));
          mockMvc.perform(as(stranger, get("/api/v1/foods").param("author", anId))).andExpect(jsonPath("$.items", hasSize(0)));
          mockMvc.perform(as(fan, get("/api/v1/foods").param("author", anId))).andExpect(jsonPath("$.items", hasSize(2)));
     }

     private String food(Tokens user, String name, String visibility) throws Exception {
          String body = """
                    {"nameFood":"%s","typeFood":"Món chính","ration":1,"calo":400,"mainMaterial":"Gạo"%s}
                    """.formatted(name, visibility == null ? "" : ",\"visibility\":\"" + visibility + "\"");
          return JsonPath.read(mockMvc.perform(as(user, json(post("/api/v1/foods"), body))).andExpect(status().isCreated())
                    .andReturn().getResponse().getContentAsString(), "$.id");
     }

     private String id(Tokens user) throws Exception {
          return JsonPath.read(mockMvc.perform(as(user, get("/api/v1/users/me"))).andReturn().getResponse()
                    .getContentAsString(), "$.id");
     }

}
