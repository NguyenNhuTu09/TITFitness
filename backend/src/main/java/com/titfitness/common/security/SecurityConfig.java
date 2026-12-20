package com.titfitness.common.security;

import java.util.List;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import com.titfitness.common.config.CorsProperties;

/**
 * Stateless API security: every request carries a short-lived JWT access token in the
 * {@code Authorization: Bearer} header. Tokens are issued by {@code AuthService} and verified
 * by Spring Security's OAuth2 resource server support, so no custom filter is needed.
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

     private static final String[] API_DOCS = { "/swagger-ui.html", "/swagger-ui/**", "/v3/api-docs/**" };

     @Bean
     SecurityFilterChain securityFilterChain(HttpSecurity http, JwtAuthenticationConverter jwtAuthenticationConverter)
               throws Exception {
          http
                    .csrf(AbstractHttpConfigurer::disable) // no cookies/sessions, so CSRF does not apply
                    .cors(Customizer.withDefaults())
                    .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                    .authorizeHttpRequests(auth -> auth
                              .requestMatchers("/error").permitAll()
                              .requestMatchers(HttpMethod.GET, "/actuator/health", "/actuator/health/**").permitAll()
                              .requestMatchers(API_DOCS).permitAll()
                              // WebSocket handshake: the token is checked in the STOMP CONNECT frame instead.
                              .requestMatchers(HttpMethod.GET, "/ws").permitAll()
                              .requestMatchers(HttpMethod.POST,
                                        "/api/v1/auth/register",
                                        "/api/v1/auth/login",
                                        "/api/v1/auth/refresh",
                                        "/api/v1/auth/logout").permitAll()
                              .requestMatchers(HttpMethod.GET, "/api/v1/users").hasRole("ADMIN")
                              .requestMatchers(HttpMethod.GET, "/api/v1/users/me", "/api/v1/users/suggestions").authenticated()
                              .requestMatchers(HttpMethod.GET, "/api/v1/users/*").permitAll()
                              // Recipes and exercises are public to read; writing needs a login.
                              .requestMatchers(HttpMethod.GET, "/api/v1/foods/**", "/api/v1/exercises/**").permitAll()
                              .anyRequest().authenticated())
                    .oauth2ResourceServer(oauth2 -> oauth2
                              .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter)));
          return http.build();
     }

     @Bean
     PasswordEncoder passwordEncoder() {
          return new BCryptPasswordEncoder();
     }

     @Bean
     JwtDecoder jwtDecoder(JwtProperties properties) {
          NimbusJwtDecoder decoder = NimbusJwtDecoder.withSecretKey(properties.secretKey())
                    .macAlgorithm(MacAlgorithm.HS256)
                    .build();
          decoder.setJwtValidator(JwtValidators.createDefaultWithIssuer(properties.issuer()));
          return decoder;
     }

     @Bean
     JwtEncoder jwtEncoder(JwtProperties properties) {
          return new NimbusJwtEncoder(new ImmutableSecret<>(properties.secretKey()));
     }

     /** Maps the {@code roles} claim (e.g. ["ADMIN"]) to Spring authorities (ROLE_ADMIN). */
     @Bean
     JwtAuthenticationConverter jwtAuthenticationConverter() {
          JwtGrantedAuthoritiesConverter authorities = new JwtGrantedAuthoritiesConverter();
          authorities.setAuthoritiesClaimName(JwtService.ROLES_CLAIM);
          authorities.setAuthorityPrefix("ROLE_");

          JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
          converter.setJwtGrantedAuthoritiesConverter(authorities);
          return converter;
     }

     @Bean
     CorsConfigurationSource corsConfigurationSource(CorsProperties properties) {
          CorsConfiguration config = new CorsConfiguration();
          config.setAllowedOrigins(properties.allowedOrigins());
          config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
          config.setAllowedHeaders(List.of("Authorization", "Content-Type"));
          config.setMaxAge(3600L);

          UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
          source.registerCorsConfiguration("/**", config);
          return source;
     }
}
