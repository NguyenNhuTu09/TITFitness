package com.titfitness.common.web;

import java.util.Arrays;
import java.util.Locale;
import java.util.stream.Collectors;

/**
 * Sort orders for the food and exercise catalogs, as written in the {@code sort} query parameter.
 * {@link #RELEVANCE} needs a text search ({@code q}); it is the default when {@code q} is given.
 */
public enum CatalogSort {
     NEWEST, OLDEST, POPULAR, CALORIES_ASC, CALORIES_DESC, NAME, RELEVANCE;

     public static CatalogSort parse(String value, boolean hasText) {
          if (value == null || value.isBlank()) {
               return hasText ? RELEVANCE : NEWEST;
          }
          CatalogSort sort;
          try {
               sort = valueOf(value.trim().toUpperCase(Locale.ROOT));
          } catch (IllegalArgumentException e) {
               throw new IllegalArgumentException("sort must be one of " + Arrays.stream(values())
                         .map(s -> s.name().toLowerCase(Locale.ROOT)).collect(Collectors.joining(", ")));
          }
          if (sort == RELEVANCE && !hasText) {
               throw new IllegalArgumentException("sort=relevance needs a search text (q)");
          }
          return sort;
     }
}
