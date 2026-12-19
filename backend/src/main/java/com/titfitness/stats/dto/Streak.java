package com.titfitness.stats.dto;

import java.time.LocalDate;

/**
 * Consecutive active days (at least one item done).
 *
 * @param current        days in a row up to today; today not done yet does not break it
 * @param best           longest run in the last year
 * @param lastActiveDate most recent active day in the last year, or null
 */
public record Streak(int current, int best, LocalDate lastActiveDate) {
}
