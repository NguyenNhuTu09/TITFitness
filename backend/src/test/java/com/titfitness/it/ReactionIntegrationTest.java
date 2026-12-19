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

/** Likes and saves on foods and exercises, the caller's own state in responses, and the liked / saved lists. */
class ReactionIntegrationTest extends IntegrationTest {

     private Tokens alice;
     private Tokens bob;
     private String pho;
     private String salad;
     private String squat;

     @BeforeEach
     void catalog() throws Exception {
          alice = register("Alice", "alice@example.com");
          bob = register("Bob", "bob@example.com");
          pho = create(alice, "/api/v1/foods", """
                    {"nameFood":"Phở bò","typeFood":"Món chính","ration":1,"calo":450,"mainMaterial":"Bánh phở"}
                    """);
          salad = create(alice, "/api/v1/foods", """
                    {"nameFood":"Salad gà","typeFood":"Món phụ","ration":1,"calo":250,"mainMaterial":"Ức gà"}
                    """);
          squat = create(alice, "/api/v1/exercises", """
                    {"nameExer":"Squat","typeExer":"Sức mạnh","calo":150,"time":15}
                    """);
     }

     @Test
     void likeAndSaveAreSeparateAndIdempotent() throws Exception {
          mockMvc.perform(as(bob, put("/api/v1/foods/" + pho + "/save")));
          mockMvc.perform(as(bob, put("/api/v1/foods/" + pho + "/save")))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.saveCount").value(1))
                    .andExpect(jsonPath("$.saved").value(true))
                    .andExpect(jsonPath("$.likeCount").value(0))
                    .andExpect(jsonPath("$.liked").value(false));
          mockMvc.perform(as(bob, put("/api/v1/foods/" + pho + "/like")))
                    .andExpect(jsonPath("$.likeCount").value(1))
                    .andExpect(jsonPath("$.saved").value(true));
          mockMvc.perform(as(bob, delete("/api/v1/foods/" + pho + "/save")))
                    .andExpect(jsonPath("$.saveCount").value(0))
                    .andExpect(jsonPath("$.liked").value(true));
     }

     @Test
     void responsesShowTheCallersOwnState() throws Exception {
          mockMvc.perform(as(bob, put("/api/v1/foods/" + pho + "/like")));

          mockMvc.perform(as(bob, get("/api/v1/foods/" + pho)))
                    .andExpect(jsonPath("$.likedByMe").value(true))
                    .andExpect(jsonPath("$.savedByMe").value(false))
                    .andExpect(jsonPath("$.likeCount").value(1));
          mockMvc.perform(as(alice, get("/api/v1/foods/" + pho))).andExpect(jsonPath("$.likedByMe").value(false));
          mockMvc.perform(get("/api/v1/foods/" + pho)).andExpect(jsonPath("$.likedByMe").value(false));
          mockMvc.perform(as(bob, get("/api/v1/foods").param("sort", "name")))
                    .andExpect(jsonPath("$.items[*].likedByMe", contains(true, false)));
     }

     @Test
     void likedAndSavedFiltersListTheCallersItems() throws Exception {
          mockMvc.perform(as(bob, put("/api/v1/foods/" + salad + "/like")));
          mockMvc.perform(as(bob, put("/api/v1/foods/" + pho + "/save")));
          mockMvc.perform(as(alice, put("/api/v1/foods/" + pho + "/like")));

          mockMvc.perform(as(bob, get("/api/v1/foods").param("liked", "true")))
                    .andExpect(jsonPath("$.items[*].nameFood", contains("Salad gà")));
          mockMvc.perform(as(bob, get("/api/v1/foods").param("saved", "true")))
                    .andExpect(jsonPath("$.items[*].nameFood", contains("Phở bò")));
          mockMvc.perform(as(bob, get("/api/v1/foods").param("liked", "true").param("saved", "true")))
                    .andExpect(jsonPath("$.items", hasSize(0)));
     }

     @Test
     void likedAndSavedFiltersNeedALogin() throws Exception {
          mockMvc.perform(get("/api/v1/foods").param("saved", "true")).andExpect(status().isUnauthorized());
          mockMvc.perform(get("/api/v1/exercises").param("liked", "true")).andExpect(status().isUnauthorized());
     }

     @Test
     void exercisesCanBeLikedAndSavedToo() throws Exception {
          mockMvc.perform(as(bob, put("/api/v1/exercises/" + squat + "/like")))
                    .andExpect(jsonPath("$.likeCount").value(1));
          mockMvc.perform(as(bob, put("/api/v1/exercises/" + squat + "/save")))
                    .andExpect(jsonPath("$.saveCount").value(1));

          mockMvc.perform(as(bob, get("/api/v1/exercises").param("saved", "true")))
                    .andExpect(jsonPath("$.items[0].nameExer").value("Squat"))
                    .andExpect(jsonPath("$.items[0].likedByMe").value(true))
                    .andExpect(jsonPath("$.items[0].savedByMe").value(true));
     }

     @Test
     void reactingNeedsALoginAndAnExistingItem() throws Exception {
          mockMvc.perform(put("/api/v1/foods/" + pho + "/like")).andExpect(status().isUnauthorized());
          mockMvc.perform(as(bob, put("/api/v1/foods/does-not-exist/save"))).andExpect(status().isNotFound());
          mockMvc.perform(as(bob, put("/api/v1/exercises/does-not-exist/like"))).andExpect(status().isNotFound());
     }

     private String create(Tokens tokens, String path, String body) throws Exception {
          String json = mockMvc.perform(as(tokens, json(post(path), body)))
                    .andExpect(status().isCreated())
                    .andReturn().getResponse().getContentAsString();
          return JsonPath.read(json, "$.id");
     }
}
