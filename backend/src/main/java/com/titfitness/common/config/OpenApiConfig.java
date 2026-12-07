package com.titfitness.common.config;

import org.springframework.context.annotation.Configuration;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.security.SecurityScheme;

/** Swagger UI at /swagger-ui.html. Use "Authorize" with the accessToken from /api/v1/auth/login. */
@Configuration
@OpenAPIDefinition(
          info = @Info(
                    title = "TITFitness API",
                    version = "v1",
                    description = "Share healthy recipes and exercises, and plan your days."),
          security = @SecurityRequirement(name = "bearerAuth"))
@SecurityScheme(name = "bearerAuth", type = SecuritySchemeType.HTTP, scheme = "bearer", bearerFormat = "JWT")
public class OpenApiConfig {
}
