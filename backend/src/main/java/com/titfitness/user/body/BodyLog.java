package com.titfitness.user.body;

import java.time.Instant;
import java.time.LocalDate;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** One weight measurement per user and day (logging the same day again replaces it). */
@Document(collection = "body_logs")
@CompoundIndex(name = "user_date", def = "{'userId': 1, 'date': 1}", unique = true)
@Getter
@Setter
@NoArgsConstructor
public class BodyLog {

     @Id
     private String id;
     private String userId;
     private LocalDate date;
     private Double weightKg;
     private String note;

     @CreatedDate
     private Instant createdAt;

     @LastModifiedDate
     private Instant updatedAt;
}
