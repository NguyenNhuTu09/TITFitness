package com.titfitness.common.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

/**
 * The health endpoint must answer without a token (Docker and hosting health checks call it anonymously),
 * while other actuator endpoints stay unexposed. The MongoDB health check is turned off in the test properties.
 */
@SpringBootTest
@AutoConfigureMockMvc
class HealthEndpointSecurityTest {

     @Autowired
     private MockMvc mockMvc;

     @Test
     void healthIsReachableWithoutToken() throws Exception {
          int status = mockMvc.perform(get("/actuator/health")).andReturn().getResponse().getStatus();
          assertThat(status).isEqualTo(200);
     }

     @Test
     void otherActuatorEndpointsAreNotPublic() throws Exception {
          int status = mockMvc.perform(get("/actuator/env")).andReturn().getResponse().getStatus();
          assertThat(status).isIn(401, 403, 404);
     }
}
