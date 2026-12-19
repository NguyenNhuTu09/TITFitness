package com.titfitness.it;

import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;

import com.jayway.jsonpath.JsonPath;
import com.titfitness.support.IntegrationTest;

class AuthFlowIntegrationTest extends IntegrationTest {

     @Test
     void registerThenReadOwnProfile() throws Exception {
          Tokens tokens = register("Minh Anh", "MinhAnh@Example.com");

          mockMvc.perform(as(tokens, get("/api/v1/users/me")))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.email").value("minhanh@example.com"))
                    .andExpect(jsonPath("$.password").doesNotExist());
     }

     @Test
     void registeringTheSameEmailTwiceIsAConflict() throws Exception {
          register("Minh Anh", "minhanh@example.com");

          mockMvc.perform(json(post("/api/v1/auth/register"), """
                    {"lastFirstName":"Other","email":"MINHANH@example.com","password":"Secret@123","userName":"other"}
                    """))
                    .andExpect(status().isConflict());
     }

     @Test
     void loginChecksThePassword() throws Exception {
          register("Minh Anh", "minhanh@example.com");

          mockMvc.perform(json(post("/api/v1/auth/login"), """
                    {"email":"minhanh@example.com","password":"wrong-password"}
                    """))
                    .andExpect(status().isUnauthorized());
          mockMvc.perform(json(post("/api/v1/auth/login"), """
                    {"email":"minhanh@example.com","password":"Secret@123"}
                    """))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.accessToken").isNotEmpty())
                    .andExpect(jsonPath("$.tokenType").value("Bearer"));
     }

     @Test
     void refreshRotatesTheTokenAndTheOldOneStopsWorking() throws Exception {
          Tokens first = register("Minh Anh", "minhanh@example.com");

          String json = mockMvc.perform(json(post("/api/v1/auth/refresh"), refreshBody(first.refresh())))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.refreshToken").value(not(first.refresh())))
                    .andReturn().getResponse().getContentAsString();
          String newAccess = JsonPath.read(json, "$.accessToken");

          mockMvc.perform(json(post("/api/v1/auth/refresh"), refreshBody(first.refresh())))
                    .andExpect(status().isUnauthorized());
          mockMvc.perform(get("/api/v1/users/me").header("Authorization", "Bearer " + newAccess))
                    .andExpect(status().isOk());
     }

     @Test
     void logoutRevokesTheRefreshToken() throws Exception {
          Tokens tokens = register("Minh Anh", "minhanh@example.com");

          mockMvc.perform(json(post("/api/v1/auth/logout"), refreshBody(tokens.refresh())))
                    .andExpect(status().isNoContent());
          mockMvc.perform(json(post("/api/v1/auth/refresh"), refreshBody(tokens.refresh())))
                    .andExpect(status().isUnauthorized());
     }

     @Test
     void protectedRoutesNeedAValidToken() throws Exception {
          mockMvc.perform(get("/api/v1/plans")).andExpect(status().isUnauthorized());
          mockMvc.perform(get("/api/v1/plans").header("Authorization", "Bearer not-a-jwt"))
                    .andExpect(status().isUnauthorized());
     }

     @Test
     void onlyAdminsCanListUsers() throws Exception {
          Tokens user = register("Minh Anh", "minhanh@example.com");

          mockMvc.perform(as(user, get("/api/v1/users"))).andExpect(status().isForbidden());
     }

     private static String refreshBody(String refreshToken) {
          return "{\"refreshToken\":\"" + refreshToken + "\"}";
     }
}
