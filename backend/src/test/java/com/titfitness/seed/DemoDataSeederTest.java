package com.titfitness.seed;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.RETURNS_DEEP_STUBS;
import static org.mockito.Mockito.never;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.mongodb.client.result.DeleteResult;
import com.titfitness.auth.PasswordService;
import com.titfitness.user.User;
import com.titfitness.user.body.BodyLog;
import com.titfitness.auth.RefreshToken;
import com.titfitness.common.config.TestMappingContexts;
import com.titfitness.exercise.Exercise;
import com.titfitness.food.Food;
import com.titfitness.social.feed.Activity;
import com.titfitness.social.follow.Follow;
import com.titfitness.plan.DayPlan;
import com.titfitness.plan.Plan;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import com.mongodb.client.MongoCollection;
import org.bson.Document;
import org.springframework.data.mongodb.core.index.IndexOperations;
import org.junit.jupiter.api.Test;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

class DemoDataSeederTest {

     private final MongoTemplate mongoTemplate = mock(MongoTemplate.class, RETURNS_DEEP_STUBS);
     private final PasswordService passwordService = new PasswordService(new BCryptPasswordEncoder(4));
     private final DemoDataSeeder seeder = new DemoDataSeeder(mongoTemplate, passwordService,
               TestMappingContexts.appEntities());
     private final IndexOperations planIndexes = mock(IndexOperations.class);

     private static final Map<Class<?>, String> COLLECTIONS = Map.ofEntries(Map.entry(RefreshToken.class, "refresh_tokens"),
               Map.entry(DayPlan.class, "dayplans"), Map.entry(Plan.class, "plans"), Map.entry(Food.class, "foods"),
               Map.entry(Exercise.class, "exercises"), Map.entry(User.class, "users"), Map.entry(BodyLog.class, "body_logs"),
               Map.entry(Follow.class, "follows"), Map.entry(Activity.class, "activities"),
               Map.entry(com.titfitness.notification.Notification.class, "notifications"),
               Map.entry(com.titfitness.social.block.Block.class, "blocks"));

     @Test
     void wipesEveryAppCollectionThenInsertsDemoDataWithBcryptPasswords() {
          when(mongoTemplate.remove(any(Query.class), any(Class.class))).thenReturn(DeleteResult.acknowledged(3));
          when(mongoTemplate.getCollectionName(any())).thenAnswer(call -> COLLECTIONS.get(call.<Class<?>>getArgument(0)));
          // Leftover from the old app: unique plan names made the demo data fail with E11000.
          List<Document> planIndexList = List.of(
                    new Document("key", new Document("_id", 1)).append("name", "_id_"),
                    new Document("key", new Document("userId", 1)).append("name", "userId_1"),
                    new Document("key", new Document("planName", 1)).append("name", "planName_1").append("unique", true));
          when(mongoTemplate.getCollection(anyString())).thenAnswer(call -> collectionWithIndexes(
                    "plans".equals(call.getArgument(0)) ? planIndexList : List.of()));
          when(mongoTemplate.indexOps(anyString())).thenReturn(mock(IndexOperations.class));
          when(mongoTemplate.indexOps("plans")).thenReturn(planIndexes);

          DemoDataSeeder.Result result = seeder.reseed("Demo@12345");

          for (Class<?> type : DemoDataSeeder.WIPED_TYPES) {
               verify(mongoTemplate).remove(any(Query.class), eq(type));
          }
          assertThat(result.deleted()).hasSize(DemoDataSeeder.WIPED_TYPES.size()).allSatisfy((name, count) ->
                    assertThat(count).isEqualTo(3));
          assertThat(result.inserted()).containsKeys("users", "foods", "exercises", "plans", "dayplans", "body_logs");
          assertThat(result.droppedIndexes()).containsExactly("plans.planName_1");
          verify(planIndexes).dropIndex("planName_1");
          verify(planIndexes, never()).dropIndex("userId_1");
          assertThat(result.demoEmails()).contains("admin@titfitness.example");
          verify(mongoTemplate).insert(anyList(), eq(User.class));
     }

     @Test
     void storedPasswordIsABcryptHashOfTheDemoPassword() {
          String hash = passwordService.hash("Demo@12345");
          DemoDataFactory.DemoData data = new DemoDataFactory(hash, java.time.LocalDate.now()).create();

          assertThat(data.users()).allSatisfy(user ->
                    assertThat(passwordService.matches("Demo@12345", user.getPassword())).isTrue());
     }

     @SuppressWarnings("unchecked")
     static MongoCollection<Document> collectionWithIndexes(List<Document> indexes) {
          MongoCollection<Document> collection = mock(MongoCollection.class, RETURNS_DEEP_STUBS);
          when(collection.listIndexes().into(any())).thenAnswer(call -> new ArrayList<>(indexes));
          return collection;
     }
}
