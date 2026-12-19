package com.titfitness.exercise.dto;

import static com.titfitness.common.web.CatalogFilters.blankToNull;

/**
 * Query parameters of {@code GET /api/v1/exercises}. Every field is optional.
 *
 * @param q        words to look for in the name and description
 * @param maxTime  only exercises that take at most this many minutes
 * @param authorId only exercises written by this user
 */
public record ExerciseFilter(String q, String type, String difficulty, Integer minCalo, Integer maxCalo,
          Integer maxTime, String authorId) {

     public ExerciseFilter {
          q = blankToNull(q);
          type = blankToNull(type);
          difficulty = blankToNull(difficulty);
          authorId = blankToNull(authorId);
     }
}
