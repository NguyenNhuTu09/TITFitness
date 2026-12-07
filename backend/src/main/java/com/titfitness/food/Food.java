package com.titfitness.food;

import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Document(collection = "foods")
@Getter
@Setter
@NoArgsConstructor
public class Food {

     @Id
     private String id;

     /** Author. Stored as "userID" to stay compatible with existing documents. */
     @Indexed
     @Field("userID")
     private String userId;

     private String nameFood;

     @Indexed
     private String typeFood;

     private String imageFood;
     private String support;
     private Integer ration;
     private Integer calo;
     private String mainMaterial;
     private String auxiliaryMaterials;
     private String additives;
     private String cookingMethod;
     private String descFood;
     private String country;
     private List<PreparationMethod> preparationMethods = new ArrayList<>();

     /** Ids of users who liked this food. Changed only with atomic $addToSet / $pull updates. */
     private Set<String> likes = new LinkedHashSet<>();
     private Set<String> saves = new LinkedHashSet<>();

     @CreatedDate
     private Instant createdAt;

     @LastModifiedDate
     private Instant updatedAt;

     public record PreparationMethod(String imageCook, String descCook) {
     }

     public int likeCount() {
          return likes == null ? 0 : likes.size();
     }

     public int saveCount() {
          return saves == null ? 0 : saves.size();
     }
}
