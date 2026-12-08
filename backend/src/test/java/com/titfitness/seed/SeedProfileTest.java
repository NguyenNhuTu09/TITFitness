package com.titfitness.seed;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.titfitness.TitFitnessApplication;
import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringApplication;

class SeedProfileTest {

     /** Without the explicit confirmation the seed profile must stop before touching the database. */
     @Test
     void seedProfileRefusesToRunWithoutConfirmation() {
          SpringApplication app = new SpringApplication(TitFitnessApplication.class);
          app.setAdditionalProfiles("seed");

          assertThatThrownBy(() -> app.run("--app.seed.confirm-wipe=false"))
                    .isInstanceOf(IllegalStateException.class)
                    .hasMessageContaining("app.seed.confirm-wipe=true");
     }
}
