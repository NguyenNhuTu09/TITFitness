package com.titfitness.plan;

import java.time.Instant;
import java.time.LocalDate;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Document(collection = "plans")
@Getter
@Setter
@NoArgsConstructor
public class Plan {

     @Id
     private String id;

     @Indexed
     private String userId;

     private String planName;
     private LocalDate dayStart;
     private LocalDate dayEnd;
     private String descPlan;
     private PlanStatus status = PlanStatus.IN_PROGRESS;

     @CreatedDate
     private Instant createdAt;

     @LastModifiedDate
     private Instant updatedAt;
}
