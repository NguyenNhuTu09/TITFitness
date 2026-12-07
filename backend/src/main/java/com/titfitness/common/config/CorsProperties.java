package com.titfitness.common.config;

import java.util.List;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Allowed browser origins, bound from {@code app.cors.allowed-origins}
 * (env {@code CORS_ALLOWED_ORIGINS}, comma-separated).
 */
@ConfigurationProperties(prefix = "app.cors")
public record CorsProperties(List<String> allowedOrigins) {

     public CorsProperties {
          allowedOrigins = allowedOrigins == null ? List.of() : List.copyOf(allowedOrigins);
     }
}
