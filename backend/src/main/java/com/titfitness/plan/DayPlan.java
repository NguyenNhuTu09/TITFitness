package com.titfitness.plan;

import java.time.Instant;
import java.time.LocalDate;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** One day of a {@link Plan}: calories in (food) and out (exercise), plus a note. */
@Document(collection = "dayplans")
@Getter
@Setter
@NoArgsConstructor
public class DayPlan {

     @Id
     private String id;

     /** Stored as "planID" to stay compatible with existing documents. */
     @Indexed
     @Field("planID")
     private String planId;

     private String dayName;
     private LocalDate date;
     private String note;
     private Integer caloIn = 0;
     private Integer caloOut = 0;

     @CreatedDate
     private Instant createdAt;

     @LastModifiedDate
     private Instant updatedAt;
}
