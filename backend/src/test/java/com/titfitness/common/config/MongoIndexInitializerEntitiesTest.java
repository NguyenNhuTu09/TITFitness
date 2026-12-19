package com.titfitness.common.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.RETURNS_DEEP_STUBS;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.ArrayList;
import java.util.List;
import com.mongodb.client.MongoCollection;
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
          MongoMappingContext context = TestMappingContexts.appEntities();

          when(mongoTemplate.getCollection(anyString())).thenAnswer(call -> collectionWithIndexes(
                    "users".equals(call.getArgument(0)) ? existingUserIndexes : List.of()));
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
          verify(otherIndexes).createIndex(argThat(index -> index.getIndexKeys().equals(new Document("planID", 1))));
          verify(otherIndexes).createIndex(argThat(index -> index.getIndexKeys()
                    .equals(new Document("planID", 1).append("date", 1))));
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

     @Test
     void startupKeepsUndeclaredIndexesButSeedDropsThem() {
          List<Document> userIndexes = List.of(
                    new Document("key", new Document("_id", 1)).append("name", "_id_"),
                    new Document("key", new Document("email", 1)).append("name", "email_1").append("unique", true),
                    new Document("key", new Document("userName", 1)).append("name", "userName_1").append("unique", true));
          MongoIndexInitializer initializer = initializer(userIndexes);

          initializer.afterSingletonsInstantiated();
          verify(usersIndexes, never()).dropIndex(anyString());

          assertThat(initializer.dropUndeclaredIndexes("users")).containsExactly("userName_1");
          verify(usersIndexes).dropIndex("userName_1");
          verify(usersIndexes, never()).dropIndex("email_1");
          verify(usersIndexes, never()).dropIndex("_id_");
     }

     @Test
     void declaresIndexesForEveryCollection() {
          assertThat(initializer(List.of()).declaredIndexes())
                    .containsOnlyKeys("users", "foods", "exercises", "plans", "dayplans", "refresh_tokens");
     }

     @SuppressWarnings("unchecked")
     static MongoCollection<Document> collectionWithIndexes(List<Document> indexes) {
          MongoCollection<Document> collection = mock(MongoCollection.class, RETURNS_DEEP_STUBS);
          when(collection.listIndexes().into(any())).thenAnswer(call -> new ArrayList<>(indexes));
          return collection;
     }
}
