package com.titfitness.common.web;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.bson.Document;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;

/**
 * Counts for the filter chips of a catalog ("Salad 5", "Dưới 300 kcal 7").
 *
 * <p>Each dimension is counted with every other active filter applied but not its own, so a chip says how many
 * results picking it would give, and the other chips of the same group stay visible (the usual faceted search).
 */
public final class CatalogFacets {

     private CatalogFacets() {
     }

     /** A value of a field and how many items have it. */
     public record FacetValue(String value, long count) {
     }

     /** A calorie range (both bounds inclusive, either may be null) and how many items fall in it. */
     public record CalorieRange(String key, Integer min, Integer max) {
     }

     public record CalorieCount(String key, Integer min, Integer max, long count) {
     }

     /**
      * @param base       filters that always apply (author, liked, saved)
      * @param dimensions the active filter of each dimension, by dimension name; a missing or null entry means none
      */
     public record Filters(List<Criteria> base, Map<String, Criteria> dimensions, String text) {

          /** The filters for counting {@code dimension}: everything but that dimension's own filter. */
          public List<Criteria> without(String dimension) {
               List<Criteria> filters = new ArrayList<>(base);
               dimensions.forEach((name, criteria) -> {
                    if (criteria != null && !name.equals(dimension)) {
                         filters.add(criteria);
                    }
               });
               return filters;
          }

          public List<Criteria> all() {
               return without(null);
          }
     }

     public static long total(MongoTemplate mongoTemplate, String collection, Filters filters) {
          return mongoTemplate.getCollection(collection)
                    .countDocuments(CatalogSearch.match(filters.all(), filters.text()));
     }

     /** Distinct non-blank values of {@code field}, most frequent first (ties by value). */
     public static List<FacetValue> countBy(MongoTemplate mongoTemplate, String collection, Filters filters,
               String dimension, String field) {
          List<Document> pipeline = List.of(
                    new Document("$match", CatalogSearch.match(filters.without(dimension), filters.text())),
                    new Document("$group", new Document("_id", "$" + field).append("count", new Document("$sum", 1))));
          List<FacetValue> values = new ArrayList<>();
          for (Document group : mongoTemplate.getCollection(collection).aggregate(pipeline)) {
               Object value = group.get("_id");
               if (value instanceof String text && !text.isBlank()) {
                    values.add(new FacetValue(text, ((Number) group.get("count")).longValue()));
               }
          }
          values.sort(Comparator.comparingLong(FacetValue::count).reversed().thenComparing(FacetValue::value));
          return values;
     }

     /** How many items fall in each range of the {@code calo} field, in the order given. */
     public static List<CalorieCount> countCalories(MongoTemplate mongoTemplate, String collection, Filters filters,
               String dimension, List<CalorieRange> ranges) {
          Document group = new Document("_id", null);
          for (CalorieRange range : ranges) {
               List<Document> bounds = new ArrayList<>();
               if (range.min() != null) {
                    bounds.add(new Document("$gte", List.of("$calo", range.min())));
               }
               if (range.max() != null) {
                    bounds.add(new Document("$lte", List.of("$calo", range.max())));
               }
               bounds.add(new Document("$ne", List.of(new Document("$type", "$calo"), "missing")));
               group.append(range.key(), new Document("$sum",
                         new Document("$cond", List.of(new Document("$and", bounds), 1, 0))));
          }
          List<Document> pipeline = List.of(
                    new Document("$match", CatalogSearch.match(filters.without(dimension), filters.text())),
                    new Document("$group", group));
          Document result = mongoTemplate.getCollection(collection).aggregate(pipeline).first();
          Document counts = result == null ? new Document() : result;
          return ranges.stream()
                    .map(range -> new CalorieCount(range.key(), range.min(), range.max(),
                              ((Number) Objects.requireNonNullElse(counts.get(range.key()), 0)).longValue()))
                    .toList();
     }
}
