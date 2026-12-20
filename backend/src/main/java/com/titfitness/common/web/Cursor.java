package com.titfitness.common.web;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;

import org.springframework.data.mongodb.core.query.Criteria;

/**
 * Position in a list sorted by {@code createdAt} desc, then {@code _id} desc: the values of the last item of the
 * previous page. Sent to clients as an opaque base64url string of {@code epochMillis|id}.
 */
public record Cursor(Instant createdAt, String id) {

     public String encode() {
          String raw = createdAt.toEpochMilli() + "|" + id;
          return Base64.getUrlEncoder().withoutPadding().encodeToString(raw.getBytes(StandardCharsets.UTF_8));
     }

     /**
      * @return {@code null} for a missing or blank cursor (first page)
      * @throws IllegalArgumentException when the cursor was not made by {@link #encode()} (answered with 400)
      */
     public static Cursor decode(String value) {
          if (value == null || value.isBlank()) {
               return null;
          }
          try {
               String raw = new String(Base64.getUrlDecoder().decode(value.trim()), StandardCharsets.UTF_8);
               int bar = raw.indexOf('|');
               if (bar <= 0 || bar == raw.length() - 1) {
                    throw new IllegalArgumentException("bad cursor");
               }
               return new Cursor(Instant.ofEpochMilli(Long.parseLong(raw.substring(0, bar))), raw.substring(bar + 1));
          } catch (IllegalArgumentException e) { // also NumberFormatException
               throw new IllegalArgumentException("cursor is not valid; send back nextCursor from the previous page");
          }
     }

     /**
      * Items after this position: {@code createdAt < t OR (createdAt = t AND _id < id)}.
      *
      * @param createdAtField stored name of the date field
      */
     public Criteria after(String createdAtField) {
          return new Criteria().orOperator(
                    Criteria.where(createdAtField).lt(createdAt),
                    new Criteria().andOperator(Criteria.where(createdAtField).is(createdAt), Criteria.where("_id").lt(id)));
     }
}
