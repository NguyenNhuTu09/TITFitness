package com.titfitness.plan.dto;

import com.titfitness.common.visibility.Visibility;
import com.titfitness.plan.PlanStatus;

import jakarta.validation.constraints.Size;

/**
 * Renames a plan, changes its description or visibility, or marks it completed / in progress. Null fields are left
 * unchanged.
 */
public record PlanUpdateRequest(
          @Size(min = 1, max = 150) String planName,
          @Size(max = 2000) String descPlan,
          PlanStatus status,
          Visibility visibility) {
}
