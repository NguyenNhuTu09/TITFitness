package com.titfitness.seed;

import com.titfitness.social.StatsReconciler;
import com.titfitness.social.feed.ActivityService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/**
 * Wipes the app's collections and fills them with fresh demo data, then stops the application.
 *
 * <p>Runs only with the {@code seed} profile AND {@code app.seed.confirm-wipe=true}. A normal start
 * of the backend never touches existing data. See the "Demo data" section of the README.
 */
@Slf4j
@Component
@Profile("seed")
@RequiredArgsConstructor
class SeedRunner implements ApplicationRunner {

     static final String NOT_CONFIRMED_MESSAGE = """
               The 'seed' profile DELETES all users, foods, exercises and plans in the configured database.
               Add --app.seed.confirm-wipe=true (or env APP_SEED_CONFIRM_WIPE=true) to confirm.""";

     private final SeedProperties properties;
     private final DemoDataSeeder seeder;
     private final StatsReconciler statsReconciler;
     private final ActivityService activityService;
     private final ConfigurableApplicationContext context;

     @Override
     public void run(ApplicationArguments args) {
          if (!properties.confirmWipe()) {
               throw new IllegalStateException(NOT_CONFIRMED_MESSAGE);
          }
          log.warn("Wiping database '{}' and loading demo data...", seeder.databaseName());
          DemoDataSeeder.Result result = seeder.reseed(properties.demoPassword());
          log.info("Deleted: {}", result.deleted());
          if (!result.droppedIndexes().isEmpty()) {
               log.info("Dropped old indexes: {}", result.droppedIndexes());
          }
          log.info("Inserted: {}", result.inserted());
          // Feed entries and follower / like counters of the demo users, computed from the inserted data.
          log.info("Activities: {}", activityService.rebuild());
          statsReconciler.reconcile();
          log.info("Demo accounts (password '{}'): {}", properties.demoPassword(), result.demoEmails());

          // The seeder is a one-off command: stop instead of staying up like the API does.
          int exitCode = SpringApplication.exit(context, () -> 0);
          System.exit(exitCode);
     }
}
