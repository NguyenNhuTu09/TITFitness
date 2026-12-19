package com.titfitness.exercise.dto;

import java.util.List;

import com.titfitness.common.web.CatalogFacets.CalorieCount;
import com.titfitness.common.web.CatalogFacets.FacetValue;

/** Counts for the exercise library's filter chips; {@code total} matches every active filter. */
public record ExerciseFacets(long total, List<FacetValue> types, List<FacetValue> difficulties,
          List<CalorieCount> calories) {
}
