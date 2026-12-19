package com.titfitness.common.web;

import java.util.ArrayList;
import java.util.List;

import org.bson.Document;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.aggregation.Aggregation;
import org.springframework.data.mongodb.core.aggregation.AggregationOperation;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.TextCriteria;

/**
 * Paged, filtered and sorted search over a catalog collection (foods, exercises).
 *
 * <p>Text search uses the collection's MongoDB text index: whole words in any indexed field, case
 * insensitive, ranked by relevance. A query typed without accents also ignores accents in the data ("pho" finds
 * "Phở"); a query with accents matches them exactly ("bơ" does not find "bò"). Sorting by popularity needs the size of
 * the {@code likes} array, so the query runs as an aggregation. Field names are the names stored in MongoDB.
 */
public final class CatalogSearch {

     private CatalogSearch() {
     }

     /**
      * @param filters   conditions on stored field names; combined with AND
      * @param text      words to look for, or {@code null}
      * @param nameField stored field used by {@link CatalogSort#NAME}
      */
     public static <T> Page<T> find(MongoTemplate mongoTemplate, Class<T> type, List<Criteria> filters, String text,
               CatalogSort sort, String nameField, Pageable pageable) {
          Document match = match(filters, text);
          String collection = mongoTemplate.getCollectionName(type);
          long total = mongoTemplate.getCollection(collection).countDocuments(match);

          List<AggregationOperation> stages = new ArrayList<>();
          stages.add(context -> new Document("$match", match));
          if (sort == CatalogSort.RELEVANCE) {
               stages.add(context -> new Document("$addFields",
                         new Document("_score", new Document("$meta", "textScore"))));
          }
          if (sort == CatalogSort.POPULAR) {
               stages.add(context -> new Document("$addFields", new Document("_likeCount",
                         new Document("$size", new Document("$ifNull", List.of("$likes", List.of()))))));
          }
          Document order = switch (sort) {
               case NEWEST -> new Document("createdAt", -1);
               case OLDEST -> new Document("createdAt", 1);
               case POPULAR -> new Document("_likeCount", -1).append("createdAt", -1);
               case CALORIES_ASC -> new Document("calo", 1);
               case CALORIES_DESC -> new Document("calo", -1);
               case NAME -> new Document(nameField, 1);
               case RELEVANCE -> new Document("_score", -1);
          };
          order.putIfAbsent("_id", 1); // stable order across pages when values tie
          stages.add(context -> new Document("$sort", order));
          stages.add(context -> new Document("$skip", pageable.getOffset()));
          stages.add(context -> new Document("$limit", pageable.getPageSize()));

          List<T> items = mongoTemplate.aggregate(Aggregation.newAggregation(stages), collection, type)
                    .getMappedResults();
          return new PageImpl<>(items, pageable, total);
     }

     /**
      * The $match document for the filters (combined with AND) and the text search, using stored field names.
      * Typed accents are meant: "bơ" (avocado) must not find "bò" (beef). Without accents, "bo" finds both.
      */
     public static Document match(List<Criteria> filters, String text) {
          Criteria criteria = filters.isEmpty() ? new Criteria() : new Criteria().andOperator(filters);
          Document match = new Document(criteria.getCriteriaObject());
          if (text != null && !text.isBlank()) {
               match.putAll(TextCriteria.forDefaultLanguage()
                         .matching(text.trim())
                         .diacriticSensitive(hasAccents(text))
                         .getCriteriaObject());
          }
          return match;
     }

     /** True if the text has a letter outside plain ASCII, e.g. a Vietnamese accent. */
     static boolean hasAccents(String text) {
          return text.chars().anyMatch(c -> c > 127 && Character.isLetter(c));
     }
}
