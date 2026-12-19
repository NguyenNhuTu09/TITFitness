package com.titfitness.it;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.ArrayList;
import java.util.List;

import org.bson.Document;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import com.jayway.jsonpath.JsonPath;
import com.titfitness.common.config.MongoIndexInitializer;
import com.titfitness.common.config.MongoIndexInitializerAccess;
import com.titfitness.support.IntegrationTest;

/** Paging, filters, sorting and text search of the food and exercise catalogs, and the admin user list. */
class CatalogSearchIntegrationTest extends IntegrationTest {

     @Autowired
     private MongoIndexInitializer indexInitializer;

     private Tokens alice;
     private Tokens bob;
     private String bunCha;

     @BeforeEach
     void catalog() throws Exception {
          alice = register("Alice", "alice@example.com");
          bob = register("Bob", "bob@example.com");
          food(alice, "Phở bò", "Món chính", "Việt Nam", 450, "Bánh phở, thịt bò", "Nước dùng ninh xương");
          bunCha = food(alice, "Bún chả", "Món chính", "Việt Nam", 600, "Bún, thịt lợn nướng", "Món nổi tiếng Hà Nội");
          food(bob, "Salad gà", "Món phụ", "Mỹ", 250, "Ức gà, rau xà lách", "Ít calo, nhiều đạm");
          food(bob, "Sinh tố bơ", "Đồ uống", "Việt Nam", 300, "Bơ, sữa tươi", "Uống buổi sáng");
     }

     @Test
     void defaultIsNewestFirstWithPageInfo() throws Exception {
          mockMvc.perform(get("/api/v1/foods").param("size", "3"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.items[*].nameFood", contains("Sinh tố bơ", "Salad gà", "Bún chả")))
                    .andExpect(jsonPath("$.page").value(0))
                    .andExpect(jsonPath("$.size").value(3))
                    .andExpect(jsonPath("$.totalItems").value(4))
                    .andExpect(jsonPath("$.totalPages").value(2))
                    .andExpect(jsonPath("$.hasNext").value(true));
          mockMvc.perform(get("/api/v1/foods").param("size", "3").param("page", "1"))
                    .andExpect(jsonPath("$.items[*].nameFood", contains("Phở bò")))
                    .andExpect(jsonPath("$.hasNext").value(false));
     }

     @Test
     void filtersCombineWithAnd() throws Exception {
          mockMvc.perform(get("/api/v1/foods").param("type", "Món chính").param("maxCalo", "500"))
                    .andExpect(jsonPath("$.items[*].nameFood", contains("Phở bò")));
          mockMvc.perform(get("/api/v1/foods").param("country", "Việt Nam").param("minCalo", "300").param("sort", "calories_asc"))
                    .andExpect(jsonPath("$.items[*].nameFood", contains("Sinh tố bơ", "Phở bò", "Bún chả")));
          mockMvc.perform(get("/api/v1/foods").param("author", userId(bob)).param("sort", "name"))
                    .andExpect(jsonPath("$.items[*].nameFood", contains("Salad gà", "Sinh tố bơ")));
          mockMvc.perform(get("/api/v1/foods").param("type", ""))
                    .andExpect(jsonPath("$.totalItems").value(4));
     }

     @Test
     void popularSortsByNumberOfLikes() throws Exception {
          mockMvc.perform(as(alice, put("/api/v1/foods/" + bunCha + "/like")));
          mockMvc.perform(as(bob, put("/api/v1/foods/" + bunCha + "/like")));

          mockMvc.perform(get("/api/v1/foods").param("sort", "popular").param("size", "1"))
                    .andExpect(jsonPath("$.items[0].nameFood").value("Bún chả"))
                    .andExpect(jsonPath("$.items[0].likeCount").value(2));
     }

     @Test
     void textSearchIgnoresAccentsAndCaseAndLooksInIngredients() throws Exception {
          mockMvc.perform(get("/api/v1/foods").param("q", "PHO"))
                    .andExpect(jsonPath("$.items[*].nameFood", contains("Phở bò")));
          mockMvc.perform(get("/api/v1/foods").param("q", "thịt"))
                    .andExpect(jsonPath("$.totalItems").value(2));
          mockMvc.perform(get("/api/v1/foods").param("q", "ga").param("type", "Món phụ"))
                    .andExpect(jsonPath("$.items[*].nameFood", contains("Salad gà")));
     }

     @Test
     void relevancePutsNameMatchesBeforeDescriptionMatches() throws Exception {
          food(alice, "Cháo", "Món chính", "Việt Nam", 200, "Gạo", "Ăn kèm bơ");

          mockMvc.perform(get("/api/v1/foods").param("q", "bơ"))
                    .andExpect(jsonPath("$.items[*].nameFood", contains("Sinh tố bơ", "Cháo")));
     }

     @Test
     void accentsInTheQueryAreMatchedExactly() throws Exception {
          // "bơ" (avocado) and "bò" (beef) only differ by their accents.
          mockMvc.perform(get("/api/v1/foods").param("q", "bò"))
                    .andExpect(jsonPath("$.items[*].nameFood", contains("Phở bò")));
          mockMvc.perform(get("/api/v1/foods").param("q", "bo").param("sort", "name"))
                    .andExpect(jsonPath("$.items[*].nameFood", contains("Phở bò", "Sinh tố bơ")));
     }

     @Test
     void invalidParametersAreRejected() throws Exception {
          mockMvc.perform(get("/api/v1/foods").param("sort", "cheapest")).andExpect(status().isBadRequest());
          mockMvc.perform(get("/api/v1/foods").param("sort", "relevance")).andExpect(status().isBadRequest());
          mockMvc.perform(get("/api/v1/foods").param("size", "101")).andExpect(status().isBadRequest());
          mockMvc.perform(get("/api/v1/foods").param("page", "-1")).andExpect(status().isBadRequest());
          mockMvc.perform(get("/api/v1/foods").param("minCalo", "500").param("maxCalo", "100"))
                    .andExpect(status().isBadRequest());
     }

     @Test
     void exercisesHaveTheSameSearch() throws Exception {
          exercise(alice, "Chạy bộ", "Cardio", "Dễ", 300, 30, "Chạy ngoài trời");
          exercise(alice, "Squat", "Sức mạnh", "Trung bình", 150, 15, "Tập chân với tạ");
          exercise(bob, "Đạp xe", "Cardio", "Dễ", 400, 45, "Đạp xe đường dài");

          mockMvc.perform(get("/api/v1/exercises").param("type", "Cardio").param("maxTime", "40"))
                    .andExpect(jsonPath("$.items[*].nameExer", contains("Chạy bộ")));
          mockMvc.perform(get("/api/v1/exercises").param("q", "dap xe"))
                    .andExpect(jsonPath("$.items[0].nameExer").value("Đạp xe"));
          mockMvc.perform(get("/api/v1/exercises").param("difficulty", "Dễ").param("sort", "calories_desc"))
                    .andExpect(jsonPath("$.items[*].nameExer", contains("Đạp xe", "Chạy bộ")));
     }

     @Test
     void adminCanPageAndSearchUsers() throws Exception {
          mongoTemplate.getCollection("users").updateOne(new Document("email", "alice@example.com"),
                    new Document("$set", new Document("role", "Admin")));
          Tokens admin = login("alice@example.com");

          mockMvc.perform(as(admin, get("/api/v1/users").param("q", "BOB@")))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.items[*].email", contains("bob@example.com")));
          mockMvc.perform(as(admin, get("/api/v1/users").param("q", ".*")))
                    .andExpect(jsonPath("$.totalItems").value(0));
          mockMvc.perform(as(admin, get("/api/v1/users").param("size", "1")))
                    .andExpect(jsonPath("$.items", hasSize(1)))
                    .andExpect(jsonPath("$.totalItems").value(2));
     }

     @Test
     void textIndexesAreRecognisedOnTheNextStartup() {
          for (String collection : List.of("foods", "exercises")) {
               List<Document> existing = mongoTemplate.getCollection(collection).listIndexes().into(new ArrayList<>());
               assertThat(existing).anySatisfy(index -> assertThat(index.get("key", Document.class)).containsKey("_fts"));
               indexInitializer.declaredIndexes().get(collection).forEach(index ->
                         assertThat(MongoIndexInitializerAccess.plan(index, existing)).isEqualTo("KEEP"));
               assertThat(MongoIndexInitializerAccess.undeclared(existing, indexInitializer.declaredIndexes().get(collection)))
                         .isEmpty();
          }
     }

     private String food(Tokens author, String name, String type, String country, int calo, String main, String desc)
               throws Exception {
          String json = mockMvc.perform(as(author, json(post("/api/v1/foods"), """
                    {"nameFood":"%s","typeFood":"%s","country":"%s","ration":1,"calo":%d,"mainMaterial":"%s","descFood":"%s"}
                    """.formatted(name, type, country, calo, main, desc))))
                    .andExpect(status().isCreated())
                    .andReturn().getResponse().getContentAsString();
          Thread.sleep(5); // distinct createdAt, so "newest first" has a defined order
          return JsonPath.read(json, "$.id");
     }

     private void exercise(Tokens author, String name, String type, String difficulty, int calo, int time, String desc)
               throws Exception {
          mockMvc.perform(as(author, json(post("/api/v1/exercises"), """
                    {"nameExer":"%s","typeExer":"%s","difficulty":"%s","calo":%d,"time":%d,"descExer":"%s"}
                    """.formatted(name, type, difficulty, calo, time, desc))))
                    .andExpect(status().isCreated());
     }

     private String userId(Tokens tokens) throws Exception {
          String json = mockMvc.perform(as(tokens, get("/api/v1/users/me"))).andReturn().getResponse().getContentAsString();
          return JsonPath.read(json, "$.id");
     }

     private Tokens login(String email) throws Exception {
          String json = mockMvc.perform(json(post("/api/v1/auth/login"), """
                    {"email":"%s","password":"Secret@123"}
                    """.formatted(email)))
                    .andReturn().getResponse().getContentAsString();
          return new Tokens(JsonPath.read(json, "$.accessToken"), JsonPath.read(json, "$.refreshToken"));
     }
}
