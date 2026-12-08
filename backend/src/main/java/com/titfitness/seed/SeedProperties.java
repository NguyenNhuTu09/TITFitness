package com.titfitness.seed;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Settings for the demo data seeder, bound from {@code app.seed.*}. Only read when the
 * {@code seed} profile is active.
 *
 * @param confirmWipe  must be {@code true}, or the seeder refuses to run. A second, explicit switch
 *                     so that activating the profile by mistake cannot wipe a database.
 * @param demoPassword password given to every demo account (hashed with BCrypt before it is stored)
 */
@ConfigurationProperties(prefix = "app.seed")
public record SeedProperties(boolean confirmWipe, String demoPassword) {

     public static final String DEFAULT_DEMO_PASSWORD = "Demo@12345";

     public SeedProperties {
          if (demoPassword == null || demoPassword.isBlank()) {
               demoPassword = DEFAULT_DEMO_PASSWORD;
          }
          if (demoPassword.length() < 8) {
               throw new IllegalStateException("app.seed.demo-password must be at least 8 characters");
          }
     }
}
