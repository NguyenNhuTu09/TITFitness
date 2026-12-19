package com.titfitness.common.config;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import lombok.extern.slf4j.Slf4j;
import org.bson.Document;
import org.springframework.beans.factory.SmartInitializingSingleton;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.IndexDefinition;
import org.springframework.data.mongodb.core.index.MongoPersistentEntityIndexResolver;
import org.springframework.data.mongodb.core.index.MongoPersistentEntityIndexResolver.IndexDefinitionHolder;
import org.springframework.data.mongodb.core.mapping.MongoMappingContext;
import org.springframework.data.mongodb.core.mapping.MongoPersistentEntity;
import org.springframework.stereotype.Component;

/**
 * Creates the indexes declared with {@code @Indexed} at startup, replacing Spring Data's
 * {@code auto-index-creation}, which fails the whole startup when an index with the same keys already
 * exists under another name (MongoDB error 85, e.g. a legacy {@code email_1} vs Spring's {@code email}).
 *
 * <p>For each declared index:
 * <ul>
 *   <li>an existing index on the same keys with the same options (unique, sparse, TTL) is kept,
 *       whatever its name;</li>
 *   <li>an existing index on the same keys with different options is dropped and created again
 *       (dropping an index never touches documents);</li>
 *   <li>otherwise the index is created.</li>
 * </ul>
 * Runs before any {@code ApplicationRunner} (such as the demo data seeder). Turn it off with
 * {@code app.mongodb.ensure-indexes=false}.
 */
@Slf4j
@Component
@ConditionalOnProperty(name = "app.mongodb.ensure-indexes", havingValue = "true", matchIfMissing = true)
public class MongoIndexInitializer implements SmartInitializingSingleton {

     private final MongoTemplate mongoTemplate;
     private final MongoMappingContext mappingContext;

     public MongoIndexInitializer(MongoTemplate mongoTemplate, MongoMappingContext mappingContext) {
          this.mongoTemplate = mongoTemplate;
          this.mappingContext = mappingContext;
     }

     @Override
     public void afterSingletonsInstantiated() {
          declaredIndexes().forEach((collection, indexes) -> {
               indexes.forEach(index -> ensureIndex(collection, index));
               warnAboutUndeclaredUniqueIndexes(collection, indexes);
          });
     }

     /** The indexes declared by the entity classes, by collection (a collection without any is listed too). */
     public Map<String, List<IndexDefinition>> declaredIndexes() {
          MongoPersistentEntityIndexResolver resolver = new MongoPersistentEntityIndexResolver(mappingContext);
          Map<String, List<IndexDefinition>> byCollection = new LinkedHashMap<>();
          for (MongoPersistentEntity<?> entity : documentEntities()) {
               List<IndexDefinition> indexes = byCollection.computeIfAbsent(entity.getCollection(), c -> new ArrayList<>());
               for (IndexDefinitionHolder index : resolver.resolveIndexForEntity(entity)) {
                    indexes.add(index);
               }
          }
          return byCollection;
     }

     /**
      * Drops every index of the collection that no entity declares (except {@code _id_}), e.g. a unique
      * {@code planName_1} left by the old app. Used by the demo data seeder, which wipes the data anyway.
      * Normal startup only warns about such indexes, because they may have been added on purpose.
      *
      * @return the names of the dropped indexes
      */
     public List<String> dropUndeclaredIndexes(String collection) {
          List<IndexDefinition> declared = declaredIndexes().getOrDefault(collection, List.of());
          List<String> dropped = undeclared(existingIndexes(collection), declared).stream()
                    .map(index -> index.getString("name"))
                    .toList();
          dropped.forEach(name -> {
               log.warn("Dropping index '{}' on {}: not declared by the current model", name, collection);
               mongoTemplate.indexOps(collection).dropIndex(name);
          });
          return dropped;
     }

     private void warnAboutUndeclaredUniqueIndexes(String collection, List<IndexDefinition> declared) {
          for (Document index : undeclared(existingIndexes(collection), declared)) {
               if (flag(index, "unique")) {
                    log.warn("Unique index '{}' {} on {} is not declared by the current model and may reject valid "
                              + "writes. Drop it in MongoDB Compass if it is a leftover, or reset the data with the "
                              + "'seed' profile, which drops such indexes.", index.getString("name"),
                              index.get("key"), collection);
               }
          }
     }

     /** Existing indexes whose keys match none of the declared ones; {@code _id_} is never included. */
     static List<Document> undeclared(List<Document> existingIndexes, List<IndexDefinition> declared) {
          return existingIndexes.stream()
                    .filter(index -> !"_id_".equals(index.getString("name")))
                    .filter(index -> {
                         Document keys = keysOf(index);
                         return keys == null || declared.stream().noneMatch(d -> sameKeys(d.getIndexKeys(), keys));
                    })
                    .toList();
     }

     private List<Document> existingIndexes(String collection) {
          return mongoTemplate.getCollection(collection).listIndexes().into(new ArrayList<>());
     }

     private List<MongoPersistentEntity<?>> documentEntities() {
          List<MongoPersistentEntity<?>> entities = new ArrayList<>();
          for (MongoPersistentEntity<?> entity : mappingContext.getPersistentEntities()) {
               if (entity.isAnnotationPresent(org.springframework.data.mongodb.core.mapping.Document.class)) {
                    entities.add(entity);
               }
          }
          return entities;
     }

     void ensureIndex(String collection, IndexDefinition wanted) {
          Plan plan = plan(wanted, existingIndexes(collection));
          switch (plan.action()) {
               case KEEP -> log.debug("Index {} on {} already exists as '{}'", wanted.getIndexKeys(), collection,
                         plan.existingName());
               case REPLACE -> {
                    log.warn("Replacing index '{}' on {}: options differ from {} {}", plan.existingName(), collection,
                              wanted.getIndexKeys(), wanted.getIndexOptions());
                    mongoTemplate.indexOps(collection).dropIndex(plan.existingName());
                    create(collection, wanted);
               }
               case CREATE -> {
                    log.info("Creating index {} {} on {}", wanted.getIndexKeys(), wanted.getIndexOptions(), collection);
                    create(collection, wanted);
               }
          }
     }

     private void create(String collection, IndexDefinition wanted) {
          try {
               mongoTemplate.indexOps(collection).createIndex(wanted);
          } catch (RuntimeException e) {
               // Most likely duplicate values for a unique index, e.g. two users with the same email.
               throw new IllegalStateException("Cannot create index " + wanted.getIndexKeys() + " "
                         + wanted.getIndexOptions() + " on '" + collection + "'. Fix the data (see "
                         + "scripts/migrations) or reset it with the 'seed' profile. Cause: " + e.getMessage(), e);
          }
     }

     enum Action { KEEP, REPLACE, CREATE }

     record Plan(Action action, String existingName) {
     }

     /** Decides what to do by comparing keys and options, never names. */
     static Plan plan(IndexDefinition wanted, List<Document> existingIndexes) {
          for (Document existing : existingIndexes) {
               Document keys = keysOf(existing);
               if (keys != null && sameKeys(wanted.getIndexKeys(), keys)) {
                    String name = existing.getString("name");
                    return sameOptions(wanted.getIndexOptions(), existing)
                              ? new Plan(Action.KEEP, name)
                              : new Plan(Action.REPLACE, name);
               }
          }
          return new Plan(Action.CREATE, null);
     }

     /**
      * The keys of an existing index as they were declared. MongoDB stores a text index as
      * {@code {_fts: "text", _ftsx: 1}} and keeps the indexed fields in {@code weights}; this turns it back into
      * {@code {field: "text", ...}} so it can be compared with a declared text index.
      */
     static Document keysOf(Document existingIndex) {
          Document keys = existingIndex.get("key", Document.class);
          if (keys == null || !keys.containsKey("_fts")) {
               return keys;
          }
          Document declared = new Document();
          keys.forEach((field, value) -> {
               if (!"_fts".equals(field) && !"_ftsx".equals(field)) {
                    declared.put(field, value);
               }
          });
          Document weights = existingIndex.get("weights", Document.class);
          if (weights != null) {
               weights.keySet().forEach(field -> declared.put(field, "text"));
          }
          return declared;
     }

     /**
      * Same fields in the same order with the same direction/type; 1 and 1.0 count as equal. Text fields are
      * compared as a set, because MongoDB does not keep their declared order.
      */
     static boolean sameKeys(Document a, Document b) {
          if (a.size() != b.size()) {
               return false;
          }
          if (a.containsValue("text") || b.containsValue("text")) {
               return a.entrySet().equals(b.entrySet()) || textKeys(a).equals(textKeys(b))
                         && sameKeys(withoutText(a), withoutText(b));
          }
          var left = new ArrayList<>(a.entrySet());
          var right = new ArrayList<>(b.entrySet());
          for (int i = 0; i < left.size(); i++) {
               Map.Entry<String, Object> l = left.get(i);
               Map.Entry<String, Object> r = right.get(i);
               if (!l.getKey().equals(r.getKey()) || !sameValue(l.getValue(), r.getValue())) {
                    return false;
               }
          }
          return true;
     }

     private static java.util.Set<String> textKeys(Document keys) {
          java.util.Set<String> fields = new java.util.TreeSet<>();
          keys.forEach((field, value) -> {
               if ("text".equals(value)) {
                    fields.add(field);
               }
          });
          return fields;
     }

     private static Document withoutText(Document keys) {
          Document rest = new Document();
          keys.forEach((field, value) -> {
               if (!"text".equals(value)) {
                    rest.put(field, value);
               }
          });
          return rest;
     }

     /** Unique, sparse and TTL must match; for a text index the field weights and language too. */
     static boolean sameOptions(Document wanted, Document existing) {
          if (wanted.containsKey("weights") || existing.containsKey("weights")) {
               if (!sameWeights(wanted.get("weights", Document.class), existing.get("weights", Document.class))
                         || !Objects.equals(wanted.getString("default_language"), existing.getString("default_language"))) {
                    return false;
               }
          }
          return flag(wanted, "unique") == flag(existing, "unique")
                    && flag(wanted, "sparse") == flag(existing, "sparse")
                    && sameValue(wanted.get("expireAfterSeconds"), existing.get("expireAfterSeconds"));
     }

     /**
      * Weights by field. Spring Data only lists fields whose weight is not the default 1, while MongoDB lists them
      * all, so a missing field counts as weight 1. (Which fields are indexed is compared by {@link #sameKeys}.)
      */
     private static boolean sameWeights(Document wanted, Document existing) {
          Document w = wanted == null ? new Document() : wanted;
          Document e = existing == null ? new Document() : existing;
          java.util.Set<String> fields = new java.util.HashSet<>(w.keySet());
          fields.addAll(e.keySet());
          return fields.stream().allMatch(field -> sameValue(w.getOrDefault(field, 1), e.getOrDefault(field, 1)));
     }

     private static boolean flag(Document document, String key) {
          Object value = document.get(key);
          return value instanceof Boolean b ? b : value instanceof Number n && n.intValue() != 0;
     }

     private static boolean sameValue(Object a, Object b) {
          if (a instanceof Number x && b instanceof Number y) {
               return x.doubleValue() == y.doubleValue();
          }
          return Objects.equals(a, b);
     }
}
