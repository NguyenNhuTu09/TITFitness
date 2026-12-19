package com.titfitness.common.web;

import java.util.Optional;

import org.springframework.data.mongodb.core.query.Criteria;

/** Filters shared by the food and exercise catalogs. */
public final class CatalogFilters {

     private CatalogFilters() {
     }

     /** Calories between the bounds, both inclusive; either bound may be {@code null}. */
     public static Optional<Criteria> calorieRange(Integer min, Integer max) {
          if (min != null && max != null && min > max) {
               throw new IllegalArgumentException("minCalo must not be greater than maxCalo");
          }
          if (min == null && max == null) {
               return Optional.empty();
          }
          Criteria calo = Criteria.where("calo");
          if (min != null) {
               calo = calo.gte(min);
          }
          if (max != null) {
               calo = calo.lte(max);
          }
          return Optional.of(calo);
     }

     /** Blank strings count as "no filter", so {@code ?type=} behaves like no {@code type} parameter. */
     public static String blankToNull(String value) {
          return value == null || value.isBlank() ? null : value.trim();
     }
}
