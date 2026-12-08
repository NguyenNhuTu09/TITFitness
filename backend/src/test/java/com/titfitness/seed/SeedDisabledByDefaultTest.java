package com.titfitness.seed;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;

/** A normal start (no "seed" profile) never creates the seeder, so it cannot wipe anything. */
@SpringBootTest
class SeedDisabledByDefaultTest {

     @Autowired
     ApplicationContext context;

     @Test
     void seederIsNotLoaded() {
          assertThat(context.getBeansOfType(DemoDataSeeder.class)).isEmpty();
          assertThat(context.getBeansOfType(SeedRunner.class)).isEmpty();
     }
}
