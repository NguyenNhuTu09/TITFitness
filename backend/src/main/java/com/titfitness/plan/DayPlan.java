package com.titfitness.plan;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** One day of a {@link Plan}: planned meals and workouts, extra calories typed by the user, and a note. */
@Document(collection = "dayplans")
/** Days of several plans by date range, for the stats endpoints. */
@CompoundIndex(name = "plan_date", def = "{'planID': 1, 'date': 1}")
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

     /** Meals and workouts planned for the day. Changed with atomic $push / $pull / positional $set updates. */
     private List<PlanItem> items = new ArrayList<>();

     /**
      * Calories eaten outside the planned items, typed by the user. Stored as "caloIn" because that is where the
      * old app kept the whole day's total, so existing days keep their numbers without a data migration.
      */
     @Field("caloIn")
     private Integer extraCaloIn = 0;

     /** Calories burned outside the planned items; stored as "caloOut" (see {@link #extraCaloIn}). */
     @Field("caloOut")
     private Integer extraCaloOut = 0;

     @CreatedDate
     private Instant createdAt;

     @LastModifiedDate
     private Instant updatedAt;
}
