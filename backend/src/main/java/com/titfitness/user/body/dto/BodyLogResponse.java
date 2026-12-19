package com.titfitness.user.body.dto;

import java.time.LocalDate;

import com.titfitness.user.body.BodyLog;

public record BodyLogResponse(String id, LocalDate date, Double weightKg, String note) {

     public static BodyLogResponse from(BodyLog log) {
          return new BodyLogResponse(log.getId(), log.getDate(), log.getWeightKg(), log.getNote());
     }
}
