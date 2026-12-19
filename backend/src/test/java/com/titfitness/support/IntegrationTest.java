package com.titfitness.support;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.jayway.jsonpath.JsonPath;

/**
 * Base class for tests that go through the whole stack: HTTP (MockMvc), Spring Security with real JWTs,
 * services and a real MongoDB from {@link MongoTestcontainersConfig}. Needs Docker.
 * Documents are deleted before each test; indexes are kept, so unique constraints still apply.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(MongoTestcontainersConfig.class)
// Exercise the real index setup too (unit tests turn it off because they have no database).
@TestPropertySource(properties = { "app.mongodb.ensure-indexes=true", "management.health.mongodb.enabled=true" })
public abstract class IntegrationTest {

     @Autowired
     protected MockMvc mockMvc;

     @Autowired
     protected MongoTemplate mongoTemplate;

     @BeforeEach
     void deleteAllDocuments() {
          for (String collection : mongoTemplate.getCollectionNames()) {
               mongoTemplate.getCollection(collection).deleteMany(new org.bson.Document());
          }
     }

     /** Registers a user and returns its access token. */
     protected Tokens register(String name, String email) throws Exception {
          String body = """
                    {"lastFirstName":"%s","email":"%s","password":"Secret@123","userName":"%s"}
                    """.formatted(name, email, name.toLowerCase().replace(' ', '_'));
          String json = mockMvc.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
                    .andExpect(status().isCreated())
                    .andReturn().getResponse().getContentAsString();
          return new Tokens(JsonPath.read(json, "$.accessToken"), JsonPath.read(json, "$.refreshToken"));
     }

     protected static MockHttpServletRequestBuilder as(Tokens tokens, MockHttpServletRequestBuilder request) {
          return request.header("Authorization", "Bearer " + tokens.access());
     }

     protected static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder request, String body) {
          return request.contentType(MediaType.APPLICATION_JSON).content(body);
     }

     public record Tokens(String access, String refresh) {
     }
}
