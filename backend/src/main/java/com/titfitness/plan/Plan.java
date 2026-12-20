package com.titfitness.plan;

import java.time.Instant;
import java.time.LocalDate;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import com.titfitness.common.visibility.Visibility;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Document(collection = "plans")
/** A user's plans the viewer may see, newest first (profile tab). */
@CompoundIndex(name = "user_visibility_created", def = "{'userId': 1, 'visibility': 1, 'createdAt': -1}")
/** Explore: public plans by how often they were copied. */
@CompoundIndex(name = "visibility_copies", def = "{'visibility': 1, 'copyCount': -1}")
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

     /** Who may see it; {@code null} (older documents) counts as PRIVATE. Others only ever read it. */
     private Visibility visibility;

     /** How many times other users copied it ("Dùng kế hoạch này"); changed with $inc. */
     private int copyCount;

     /** The plan of another user this one was copied from, or {@code null}. */
     private CopiedFrom copiedFrom;

     @CreatedDate
     private Instant createdAt;

     @LastModifiedDate
     private Instant updatedAt;

     public record CopiedFrom(String planId, String ownerId) {
     }
}
