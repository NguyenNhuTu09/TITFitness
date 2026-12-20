package com.titfitness.notification.dto;

import java.util.List;

import jakarta.validation.constraints.Size;

/** @param ids notifications to mark read; missing or empty marks all of the caller's notifications */
public record MarkReadRequest(@Size(max = 100) List<String> ids) {
}
