package com.titfitness.it;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.ArrayList;
import java.util.List;

import org.bson.Document;
import org.junit.jupiter.api.Test;

import com.titfitness.support.IntegrationTest;

class InfrastructureIntegrationTest extends IntegrationTest {

     @Test
     void startupCreatesAUniqueIndexOnUserEmail() {
          List<Document> indexes = mongoTemplate.getCollection("users").listIndexes().into(new ArrayList<>());

          assertThat(indexes).anySatisfy(index -> {
               assertThat(index.get("key", Document.class)).containsOnlyKeys("email");
               assertThat(index.getBoolean("unique", false)).isTrue();
          });
     }

     @Test
     void healthIsUpWhenMongoIsReachable() throws Exception {
          mockMvc.perform(get("/actuator/health"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value("UP"));
     }
}
