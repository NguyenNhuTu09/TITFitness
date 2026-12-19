package com.titfitness.it;

import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.jayway.jsonpath.JsonPath;
import com.titfitness.support.IntegrationTest;

/** Counts behind the library's filter chips. */
class CatalogFacetsIntegrationTest extends IntegrationTest {

     private Tokens alice;
     private String salad;

     @BeforeEach
     void catalog() throws Exception {
          alice = register("Alice", "alice@example.com");
          food("Phở bò", "Món chính", "Việt Nam", 450);
          food("Bún chả", "Món chính", "Việt Nam", 600);
          food("Cơm gà", "Món chính", "Việt Nam", 520);
          salad = food("Salad gà", "Salad", "Mỹ", 250);
          food("Salad cá ngừ", "Salad", "Mỹ", 300);
          food("Sinh tố bơ", "Đồ uống", "Việt Nam", 280);
          exercise("Squat", "Sức mạnh", "Trung bình", 60);
          exercise("Plank", "Bụng", "Dễ", 30);
          exercise("Chạy bộ", "Cardio", "Dễ", 300);
     }

     @Test
     void withoutFiltersEveryGroupCountsTheWholeCatalog() throws Exception {
          mockMvc.perform(get("/api/v1/foods/facets"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.total").value(6))
                    .andExpect(jsonPath("$.types[*].value", contains("Món chính", "Salad", "Đồ uống")))
                    .andExpect(jsonPath("$.types[*].count", contains(3, 2, 1)))
                    .andExpect(jsonPath("$.countries[*].value", contains("Việt Nam", "Mỹ")))
                    .andExpect(jsonPath("$.calories[*].key", contains("UNDER_300", "FROM_300_TO_500", "OVER_500")))
                    .andExpect(jsonPath("$.calories[*].count", contains(2, 2, 2)))
                    .andExpect(jsonPath("$.calories[0].max").value(299))
                    .andExpect(jsonPath("$.calories[2].min").value(501));
     }

     @Test
     void eachGroupIsCountedUnderTheOtherFiltersButNotItsOwn() throws Exception {
          mockMvc.perform(get("/api/v1/foods/facets").param("type", "Món chính").param("maxCalo", "500"))
                    .andExpect(jsonPath("$.total").value(1))
                    // types: only the calorie filter applies -> Phở bò, both salads, Sinh tố bơ
                    .andExpect(jsonPath("$.types[*].value", contains("Salad", "Món chính", "Đồ uống")))
                    .andExpect(jsonPath("$.types[*].count", contains(2, 1, 1)))
                    // calories: only the type filter applies -> the three main dishes
                    .andExpect(jsonPath("$.calories[*].count", contains(0, 1, 2)))
                    // countries: both filters apply -> Phở bò
                    .andExpect(jsonPath("$.countries[*].value", contains("Việt Nam")));
     }

     @Test
     void textSearchAndPersonalFiltersNarrowEveryCount() throws Exception {
          mockMvc.perform(get("/api/v1/foods/facets").param("q", "salad"))
                    .andExpect(jsonPath("$.total").value(2))
                    .andExpect(jsonPath("$.types[*].value", contains("Salad")));

          mockMvc.perform(as(alice, put("/api/v1/foods/" + salad + "/like"))).andExpect(status().isOk());
          mockMvc.perform(as(alice, get("/api/v1/foods/facets").param("liked", "true")))
                    .andExpect(jsonPath("$.total").value(1))
                    .andExpect(jsonPath("$.calories[*].count", contains(1, 0, 0)));
          mockMvc.perform(get("/api/v1/foods/facets").param("liked", "true")).andExpect(status().isUnauthorized());
     }

     @Test
     void exercisesCountTypesDifficultiesAndCalories() throws Exception {
          mockMvc.perform(get("/api/v1/exercises/facets").param("difficulty", "Dễ"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.total").value(2))
                    .andExpect(jsonPath("$.difficulties[*].value", contains("Dễ", "Trung bình")))
                    .andExpect(jsonPath("$.difficulties[*].count", contains(2, 1)))
                    .andExpect(jsonPath("$.types[*].value", contains("Bụng", "Cardio")))
                    .andExpect(jsonPath("$.calories[*].count", contains(1, 0, 1)));
     }

     private String food(String name, String type, String country, int calo) throws Exception {
          String json = mockMvc.perform(as(alice, json(post("/api/v1/foods"), """
                    {"nameFood":"%s","typeFood":"%s","country":"%s","ration":1,"calo":%d,"mainMaterial":"x"}
                    """.formatted(name, type, country, calo))))
                    .andExpect(status().isCreated())
                    .andReturn().getResponse().getContentAsString();
          return JsonPath.read(json, "$.id");
     }

     private void exercise(String name, String type, String difficulty, int calo) throws Exception {
          mockMvc.perform(as(alice, json(post("/api/v1/exercises"), """
                    {"nameExer":"%s","typeExer":"%s","difficulty":"%s","calo":%d,"time":10}
                    """.formatted(name, type, difficulty, calo))))
                    .andExpect(status().isCreated());
     }
}
