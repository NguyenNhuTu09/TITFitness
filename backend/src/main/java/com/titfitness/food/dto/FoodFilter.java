package com.titfitness.food.dto;

import static com.titfitness.common.web.CatalogFilters.blankToNull;

/**
 * Query parameters of {@code GET /api/v1/foods}. Every field is optional.
 *
 * @param q        words to look for in the name, main ingredients and description
 * @param type     exact food type, e.g. "Món chính"
 * @param authorId only foods written by this user
 */
public record FoodFilter(String q, String type, String country, Integer minCalo, Integer maxCalo, String authorId) {

     public FoodFilter {
          q = blankToNull(q);
          type = blankToNull(type);
          country = blankToNull(country);
          authorId = blankToNull(authorId);
     }
}
