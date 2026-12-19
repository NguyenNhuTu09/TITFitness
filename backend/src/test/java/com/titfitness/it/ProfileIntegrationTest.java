package com.titfitness.it;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.time.ZoneId;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.jayway.jsonpath.JsonPath;
import com.titfitness.support.IntegrationTest;

/** Profile edits, password change, body profile with energy needs, and the weight log. */
class ProfileIntegrationTest extends IntegrationTest {

     private static final LocalDate TODAY = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"));

     private Tokens anh;

     @BeforeEach
     void user() throws Exception {
          anh = register("Minh Anh", "anh@example.com");
     }

     @Test
     void patchChangesOnlyTheFieldsSent() throws Exception {
          mockMvc.perform(as(anh, json(patch("/api/v1/users/me"), """
                    {"phone":"0901234567","gender":"Nữ","avatar":"https://example.com/a.png"}
                    """)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.phone").value("0901234567"))
                    .andExpect(jsonPath("$.lastFirstName").value("Minh Anh"));
          mockMvc.perform(as(anh, json(patch("/api/v1/users/me"), """
                    {"lastFirstName":"Nguyễn Minh Anh","avatar":""}
                    """)))
                    .andExpect(jsonPath("$.lastFirstName").value("Nguyễn Minh Anh"))
                    .andExpect(jsonPath("$.phone").value("0901234567"))
                    .andExpect(jsonPath("$.avatar").doesNotExist());
     }

     @Test
     void patchCannotChangeEmailOrRoleAndValidates() throws Exception {
          mockMvc.perform(as(anh, json(patch("/api/v1/users/me"), """
                    {"email":"evil@example.com","role":"Admin"}
                    """)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.email").value("anh@example.com"))
                    .andExpect(jsonPath("$.role").value("User"));
          mockMvc.perform(as(anh, json(patch("/api/v1/users/me"), """
                    {"phone":"abc","birthDate":"2999-01-01"}
                    """)))
                    .andExpect(status().isBadRequest());
     }

     @Test
     void changingThePasswordEndsOtherSessions() throws Exception {
          mockMvc.perform(as(anh, json(put("/api/v1/users/me/password"), """
                    {"currentPassword":"wrong-one","newPassword":"NewSecret@456"}
                    """)))
                    .andExpect(status().isUnauthorized());

          String json = mockMvc.perform(as(anh, json(put("/api/v1/users/me/password"), """
                    {"currentPassword":"Secret@123","newPassword":"NewSecret@456"}
                    """)))
                    .andExpect(status().isOk())
                    .andReturn().getResponse().getContentAsString();

          mockMvc.perform(json(post("/api/v1/auth/refresh"), "{\"refreshToken\":\"" + anh.refresh() + "\"}"))
                    .andExpect(status().isUnauthorized());
          mockMvc.perform(json(post("/api/v1/auth/refresh"),
                    "{\"refreshToken\":\"" + JsonPath.read(json, "$.refreshToken") + "\"}"))
                    .andExpect(status().isOk());
          mockMvc.perform(json(post("/api/v1/auth/login"), """
                    {"email":"anh@example.com","password":"Secret@123"}
                    """))
                    .andExpect(status().isUnauthorized());
          mockMvc.perform(json(post("/api/v1/auth/login"), """
                    {"email":"anh@example.com","password":"NewSecret@456"}
                    """))
                    .andExpect(status().isOk());
     }

     @Test
     void energyNeedsTheBodyProfile() throws Exception {
          mockMvc.perform(as(anh, get("/api/v1/users/me/energy")))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.bmr").doesNotExist())
                    .andExpect(jsonPath("$.missing", contains("birthDate", "heightCm", "weightKg", "activityLevel")));

          mockMvc.perform(as(anh, json(patch("/api/v1/users/me"), """
                    {"gender":"Nữ","birthDate":"%s"}
                    """.formatted(TODAY.minusYears(30)))));
          mockMvc.perform(as(anh, json(put("/api/v1/users/me/body"), """
                    {"heightCm":165,"weightKg":60,"activityLevel":"MODERATE","goal":"LOSE_WEIGHT"}
                    """)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.goal").value("LOSE_WEIGHT"));

          mockMvc.perform(as(anh, get("/api/v1/users/me/energy")))
                    .andExpect(jsonPath("$.bmr").value(1320))
                    .andExpect(jsonPath("$.tdee").value(2046))
                    .andExpect(jsonPath("$.suggestedTarget").value(1546))
                    .andExpect(jsonPath("$.missing", hasSize(0)));
          mockMvc.perform(as(anh, get("/api/v1/users/me"))).andExpect(jsonPath("$.body.heightCm").value(165));
     }

     @Test
     void bodyProfileIsValidated() throws Exception {
          mockMvc.perform(as(anh, json(put("/api/v1/users/me/body"), """
                    {"heightCm":20,"weightKg":1000,"activityLevel":"LAZY"}
                    """)))
                    .andExpect(status().isBadRequest());
     }

     @Test
     void weightLogKeepsOneEntryPerDayAndUpdatesTheProfile() throws Exception {
          mockMvc.perform(as(anh, json(post("/api/v1/users/me/body-logs"), """
                    {"date":"%s","weightKg":61.2}
                    """.formatted(TODAY.minusDays(7)))))
                    .andExpect(status().isOk());
          mockMvc.perform(as(anh, json(post("/api/v1/users/me/body-logs"), """
                    {"weightKg":60.5,"note":"Sau khi chạy"}
                    """)))
                    .andExpect(jsonPath("$.date").value(TODAY.toString()));
          mockMvc.perform(as(anh, json(post("/api/v1/users/me/body-logs"), """
                    {"weightKg":60.4}
                    """)));

          String json = mockMvc.perform(as(anh, get("/api/v1/users/me/body-logs")))
                    .andExpect(jsonPath("$[*].weightKg", contains(61.2, 60.4)))
                    .andReturn().getResponse().getContentAsString();
          mockMvc.perform(as(anh, get("/api/v1/users/me/body"))).andExpect(jsonPath("$.weightKg").value(60.4));

          // Deleting today's entry puts the profile back to the latest remaining weight.
          String todayId = JsonPath.read(json, "$[1].id");
          mockMvc.perform(as(anh, delete("/api/v1/users/me/body-logs/" + todayId))).andExpect(status().isNoContent());
          mockMvc.perform(as(anh, get("/api/v1/users/me/body"))).andExpect(jsonPath("$.weightKg").value(61.2));
     }

     @Test
     void weightLogRulesAndPrivacy() throws Exception {
          mockMvc.perform(as(anh, json(post("/api/v1/users/me/body-logs"), """
                    {"date":"%s","weightKg":60}
                    """.formatted(TODAY.plusDays(2)))))
                    .andExpect(status().isBadRequest());
          mockMvc.perform(as(anh, get("/api/v1/users/me/body-logs").param("from", "2026-12-10").param("to", "2026-12-01")))
                    .andExpect(status().isBadRequest());

          String json = mockMvc.perform(as(anh, json(post("/api/v1/users/me/body-logs"), "{\"weightKg\":60}")))
                    .andReturn().getResponse().getContentAsString();
          Tokens other = register("Other", "other@example.com");
          mockMvc.perform(as(other, delete("/api/v1/users/me/body-logs/" + JsonPath.read(json, "$.id"))))
                    .andExpect(status().isNotFound());
          mockMvc.perform(as(other, get("/api/v1/users/me/body-logs"))).andExpect(jsonPath("$", hasSize(0)));
          mockMvc.perform(get("/api/v1/users/me/body-logs")).andExpect(status().isUnauthorized());
     }
}
