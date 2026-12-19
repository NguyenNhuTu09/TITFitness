package com.titfitness.it;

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

class FoodIntegrationTest extends IntegrationTest {

     private static final String PHO = """
               {"nameFood":"Phở bò","typeFood":"Món chính","ration":2,"calo":450,"mainMaterial":"Bánh phở, thịt bò",
                "preparationMethods":[{"descCook":"Ninh xương 6 tiếng"}]}
               """;

     private Tokens author;
     private Tokens otherUser;

     @BeforeEach
     void users() throws Exception {
          author = register("Author", "author@example.com");
          otherUser = register("Other", "other@example.com");
     }

     @Test
     void anyoneCanReadButOnlyLoggedInUsersCanCreate() throws Exception {
          mockMvc.perform(json(post("/api/v1/foods"), PHO)).andExpect(status().isUnauthorized());
          String id = create(author, PHO);

          mockMvc.perform(get("/api/v1/foods")).andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(1)));
          mockMvc.perform(get("/api/v1/foods/" + id))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.nameFood").value("Phở bò"))
                    .andExpect(jsonPath("$.preparationMethods", hasSize(1)));
     }

     @Test
     void invalidBodyIsRejectedWithFieldErrors() throws Exception {
          mockMvc.perform(as(author, json(post("/api/v1/foods"), """
                    {"nameFood":"","typeFood":"Món chính","ration":0,"calo":-1,"mainMaterial":"x"}
                    """)))
                    .andExpect(status().isBadRequest());
     }

     @Test
     void onlyTheAuthorCanChangeOrDelete() throws Exception {
          String id = create(author, PHO);
          String renamed = PHO.replace("Phở bò", "Phở gà");

          mockMvc.perform(as(otherUser, json(put("/api/v1/foods/" + id), renamed))).andExpect(status().isForbidden());
          mockMvc.perform(as(otherUser, delete("/api/v1/foods/" + id))).andExpect(status().isForbidden());

          mockMvc.perform(as(author, json(put("/api/v1/foods/" + id), renamed)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.nameFood").value("Phở gà"));
          mockMvc.perform(as(author, delete("/api/v1/foods/" + id))).andExpect(status().isNoContent());
          mockMvc.perform(get("/api/v1/foods/" + id)).andExpect(status().isNotFound());
     }

     @Test
     void likeIsIdempotentAndCountsEachUserOnce() throws Exception {
          String id = create(author, PHO);

          mockMvc.perform(as(otherUser, put("/api/v1/foods/" + id + "/like"))).andExpect(status().isOk());
          mockMvc.perform(as(otherUser, put("/api/v1/foods/" + id + "/like")))
                    .andExpect(jsonPath("$.likeCount").value(1))
                    .andExpect(jsonPath("$.liked").value(true));
          mockMvc.perform(as(author, put("/api/v1/foods/" + id + "/like"))).andExpect(jsonPath("$.likeCount").value(2));
          mockMvc.perform(as(otherUser, delete("/api/v1/foods/" + id + "/like")))
                    .andExpect(jsonPath("$.likeCount").value(1))
                    .andExpect(jsonPath("$.liked").value(false));
     }

     @Test
     void searchFindsFoodsByPartOfTheName() throws Exception {
          create(author, PHO);
          create(author, PHO.replace("Phở bò", "Bún chả"));

          mockMvc.perform(get("/api/v1/foods/search").param("name", "bún"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$", hasSize(1)))
                    .andExpect(jsonPath("$[0].nameFood").value("Bún chả"));
     }

     private String create(Tokens tokens, String body) throws Exception {
          String json = mockMvc.perform(as(tokens, json(post("/api/v1/foods"), body)))
                    .andExpect(status().isCreated())
                    .andReturn().getResponse().getContentAsString();
          return JsonPath.read(json, "$.id");
     }
}
