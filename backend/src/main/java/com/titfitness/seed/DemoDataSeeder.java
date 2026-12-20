package com.titfitness.seed;

import com.titfitness.auth.PasswordService;
import com.titfitness.auth.RefreshToken;
import com.titfitness.common.config.MongoIndexInitializer;
import com.titfitness.exercise.Exercise;
import com.titfitness.food.Food;
import com.titfitness.notification.Notification;
import com.titfitness.social.block.Block;
import com.titfitness.social.feed.Activity;
import com.titfitness.social.follow.Follow;
import com.titfitness.plan.DayPlan;
import com.titfitness.user.body.BodyLog;
import com.titfitness.plan.Plan;
import com.titfitness.user.User;
import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.mapping.MongoMappingContext;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;

/**
 * Deletes every document of the app's collections and inserts a fresh {@link DemoDataFactory} data set.
 *
 * <p>Documents are removed one collection at a time with {@code deleteMany}, not by dropping the
 * collections, so the declared indexes (unique email, TTL on refresh tokens, ...) stay in place.
 * Indexes the current model does not declare (leftovers of the old app) are dropped.
 */
@Service
@Profile("seed")
@RequiredArgsConstructor
class DemoDataSeeder {

     /** Order matters only for readability of the log; there are no foreign keys in MongoDB. */
     static final List<Class<?>> WIPED_TYPES = List.of(
               RefreshToken.class, Notification.class, Block.class, Follow.class, Activity.class, BodyLog.class, DayPlan.class, Plan.class, Food.class, Exercise.class,
               User.class);

     private final MongoTemplate mongoTemplate;
     private final PasswordService passwordService;
     private final MongoMappingContext mappingContext;
     private final Clock clock = Clock.systemDefaultZone();

     String databaseName() {
          return mongoTemplate.getDb().getName();
     }

     Result reseed(String demoPassword) {
          Map<String, Long> deleted = new LinkedHashMap<>();
          MongoIndexInitializer indexes = new MongoIndexInitializer(mongoTemplate, mappingContext);
          List<String> droppedIndexes = new ArrayList<>();
          for (Class<?> type : WIPED_TYPES) {
               String collection = mongoTemplate.getCollectionName(type);
               deleted.put(collection, mongoTemplate.remove(new Query(), type).getDeletedCount());
               // Leftover indexes of the old app (e.g. a unique planName_1) would reject the demo data.
               indexes.dropUndeclaredIndexes(collection).forEach(name -> droppedIndexes.add(collection + "." + name));
          }

          DemoDataFactory.DemoData data = new DemoDataFactory(passwordService.hash(demoPassword), LocalDate.now(clock))
                    .create();

          Map<String, Integer> inserted = new LinkedHashMap<>();
          insert(inserted, data.users(), User.class);
          insert(inserted, data.foods(), Food.class);
          insert(inserted, data.exercises(), Exercise.class);
          insert(inserted, data.plans(), Plan.class);
          insert(inserted, data.dayPlans(), DayPlan.class);
          insert(inserted, data.bodyLogs(), BodyLog.class);
          insert(inserted, data.follows(), Follow.class);

          List<String> emails = data.users().stream().map(User::getEmail).toList();
          return new Result(deleted, droppedIndexes, inserted, emails);
     }

     private <T> void insert(Map<String, Integer> inserted, List<T> documents, Class<T> type) {
          mongoTemplate.insert(documents, type);
          inserted.put(mongoTemplate.getCollectionName(type), documents.size());
     }

     record Result(Map<String, Long> deleted, List<String> droppedIndexes, Map<String, Integer> inserted, List<String> demoEmails) {
     }
}
