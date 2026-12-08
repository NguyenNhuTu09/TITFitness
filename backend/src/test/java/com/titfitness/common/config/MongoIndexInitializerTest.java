package com.titfitness.common.config;

import static org.assertj.core.api.Assertions.assertThat;

import com.titfitness.common.config.MongoIndexInitializer.Action;
import java.util.List;
import org.bson.Document;
import org.junit.jupiter.api.Test;
import org.springframework.data.mongodb.core.index.Index;
import org.springframework.data.domain.Sort;
import java.time.Duration;

class MongoIndexInitializerTest {

     private static final Index UNIQUE_EMAIL = new Index().on("email", Sort.Direction.ASC).named("email").unique();

     @Test
     void keepsALegacyIndexWithTheSameKeysAndOptionsWhateverItsName() {
          // The case from the old database: unique index named "email_1" instead of "email".
          var plan = MongoIndexInitializer.plan(UNIQUE_EMAIL, List.of(
                    new Document("key", new Document("_id", 1)).append("name", "_id_"),
                    new Document("key", new Document("email", 1)).append("name", "email_1").append("unique", true)));

          assertThat(plan.action()).isEqualTo(Action.KEEP);
          assertThat(plan.existingName()).isEqualTo("email_1");
     }

     @Test
     void replacesAnIndexOnTheSameKeysWithDifferentOptions() {
          // e.g. an old non-unique email index.
          var plan = MongoIndexInitializer.plan(UNIQUE_EMAIL, List.of(
                    new Document("key", new Document("email", 1)).append("name", "email_1")));

          assertThat(plan.action()).isEqualTo(Action.REPLACE);
          assertThat(plan.existingName()).isEqualTo("email_1");
     }

     @Test
     void createsAMissingIndex() {
          var plan = MongoIndexInitializer.plan(UNIQUE_EMAIL, List.of(
                    new Document("key", new Document("_id", 1)).append("name", "_id_")));

          assertThat(plan.action()).isEqualTo(Action.CREATE);
     }

     @Test
     void comparesNumbersByValueAndTtlOptions() {
          Index ttl = new Index().on("expiresAt", Sort.Direction.ASC).named("expiresAt").expire(Duration.ZERO);

          assertThat(MongoIndexInitializer.plan(ttl, List.of(new Document("key", new Document("expiresAt", 1.0))
                    .append("name", "expiresAt_1").append("expireAfterSeconds", 0))).action()).isEqualTo(Action.KEEP);
          assertThat(MongoIndexInitializer.plan(ttl, List.of(new Document("key", new Document("expiresAt", 1))
                    .append("name", "expiresAt_1").append("expireAfterSeconds", 3600L))).action())
                    .isEqualTo(Action.REPLACE);
          assertThat(MongoIndexInitializer.plan(ttl, List.of(new Document("key", new Document("expiresAt", -1))
                    .append("name", "expiresAt_-1"))).action()).isEqualTo(Action.CREATE);
     }
}
