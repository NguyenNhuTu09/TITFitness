package com.titfitness.food.dto;

import java.util.List;

import com.titfitness.common.web.CatalogFacets.CalorieCount;
import com.titfitness.common.web.CatalogFacets.FacetValue;

/** Counts for the food library's filter chips; {@code total} matches every active filter. */
public record FoodFacets(long total, List<FacetValue> types, List<FacetValue> countries, List<CalorieCount> calories) {
}
