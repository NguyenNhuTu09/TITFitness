package com.titfitness.exercise;

import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.index.TextIndexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;

import com.titfitness.common.reaction.Reactable;
import com.titfitness.common.visibility.Visibility;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** {@code language = "none"}: the text index does no stemming, which is English-only and wrong for Vietnamese. */
@Document(collection = "exercises", language = "none")
/** An author's items the viewer may see, newest first (profile tabs, feed). */
@CompoundIndex(name = "author_visibility_created", def = "{'userID': 1, 'visibility': 1, 'createdAt': -1}")
@Getter
@Setter
@NoArgsConstructor
public class Exercise implements Reactable {

     @Id
     private String id;

     /** Author. Stored as "userID" to stay compatible with existing documents. */
     @Indexed
     @Field("userID")
     private String userId;

     @TextIndexed(weight = 3)
     private String nameExer;

     @Indexed
     private String typeExer;

     private String imageExer;
     private String support;
     private Integer ration;
     private Integer calo;
     /** Duration in minutes. */
     private Integer time;
     @Indexed
     private String difficulty;
     private String targetAudience;
     @TextIndexed
     private String descExer;
     private List<Processing> processing = new ArrayList<>();
     private Set<String> likes = new LinkedHashSet<>();
     private Set<String> saves = new LinkedHashSet<>();

     /** Who may see it; {@code null} (older documents) counts as PUBLIC. */
     private Visibility visibility;

     @CreatedDate
     private Instant createdAt;

     @LastModifiedDate
     private Instant updatedAt;

     public record Processing(String imageProcess, String descProcess) {
     }
}
