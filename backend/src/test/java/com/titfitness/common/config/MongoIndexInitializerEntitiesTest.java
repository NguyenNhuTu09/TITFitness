package com.titfitness.common.config;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.RETURNS_DEEP_STUBS;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.titfitness.auth.RefreshToken;
import com.titfitness.exercise.Exercise;
import com.titfitness.food.Food;
import com.titfitness.plan.DayPlan;
import com.titfitness.plan.Plan;
import com.titfitness.user.User;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import org.bson.Document;
import org.junit.jupiter.api.Test;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.IndexOperations;
import org.springframework.data.mongodb.core.mapping.MongoMappingContext;

/** Runs the initializer over the real entity classes, with MongoDB mocked. */
class MongoIndexInitializerEntitiesTest {

     private final MongoTemplate mongoTemplate = mock(MongoTemplate.class, RETURNS_DEEP_STUBS);
     private final IndexOperations usersIndexes = mock(IndexOperations.class);
     private final IndexOperations otherIndexes = mock(IndexOperations.class);

     private MongoIndexInitializer initializer(List<Document> existingUserIndexes) {
          MongoMappingContext context = new MongoMappingContext();
          context.setInitialEntitySet(Set.of(User.class, Food.class, Exercise.class, Plan.class, DayPlan.class,
                    RefreshToken.class));
          context.setSimpleTypeHolder(new MongoConfig().mongoCustomConversions().getSimpleTypeHolder());
          context.afterPropertiesSet();

          when(mongoTemplate.getCollection(anyString()).listIndexes().into(any()))
                    .thenAnswer(call -> new ArrayList<>());
          when(mongoTemplate.getCollection("users").listIndexes().into(any()))
                    .thenReturn(new ArrayList<>(existingUserIndexes));
          when(mongoTemplate.indexOps(anyString())).thenReturn(otherIndexes);
          when(mongoTemplate.indexOps("users")).thenReturn(usersIndexes);
          return new MongoIndexInitializer(mongoTemplate, context);
     }

     @Test
     void legacyEmailIndexIsKeptAndOtherIndexesAreCreated() {
          initializer(List.of(new Document("key", new Document("email", 1)).append("name", "email_1")
                    .append("unique", true))).afterSingletonsInstantiated();

          verify(usersIndexes, never()).createIndex(any());
          verify(usersIndexes, never()).dropIndex(anyString());
          verify(otherIndexes).createIndex(argThat(index -> index.getIndexKeys().containsKey("tokenHash")
                    && Boolean.TRUE.equals(index.getIndexOptions().get("unique"))));
          verify(otherIndexes).createIndex(argThat(index -> index.getIndexKeys().containsKey("expiresAt")
                    && index.getIndexOptions().get("expireAfterSeconds") != null));
          verify(otherIndexes).createIndex(argThat(index -> index.getIndexKeys().containsKey("planID")));
     }

     @Test
     void missingEmailIndexIsCreatedUnique() {
          initializer(List.of()).afterSingletonsInstantiated();

          verify(usersIndexes).createIndex(argThat(index -> index.getIndexKeys().equals(new Document("email", 1))
                    && Boolean.TRUE.equals(index.getIndexOptions().get("unique"))));
     }

     @Test
     void nonUniqueLegacyEmailIndexIsReplaced() {
          initializer(List.of(new Document("key", new Document("email", 1)).append("name", "email_1")))
                    .afterSingletonsInstantiated();

          verify(usersIndexes).dropIndex("email_1");
          verify(usersIndexes).createIndex(any());
     }
}
