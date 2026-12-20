package com.titfitness.social.feed;

import java.time.Instant;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

import com.titfitness.common.visibility.Visibility;
import com.titfitness.social.ContentType;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * "actor shared a food / exercise / plan": one entry per shared item, the feed's index. It mirrors the item's
 * visibility; a PRIVATE item has no entry, so sharing a plan later posts it at that time.
 */
@Document(collection = "activities")
/** Feed: activities of the followed accounts, newest first. */
@CompoundIndex(name = "actor_created", def = "{'actorId': 1, 'createdAt': -1, '_id': -1}")
@CompoundIndex(name = "type_ref", def = "{'type': 1, 'refId': 1}", unique = true)
@Getter
@Setter
@NoArgsConstructor
public class Activity {

     @Id
     private String id;

     private String actorId;
     private ContentType type;
     private String refId;
     private Visibility visibility;
     private Instant createdAt;
}
