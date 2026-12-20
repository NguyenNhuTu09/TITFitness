package com.titfitness.social.block;

import java.time.Instant;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** "blocker blocked blocked": they no longer see each other's profile, content or lists, and cannot follow. */
@Document(collection = "blocks")
@CompoundIndex(name = "blocker_blocked", def = "{'blockerId': 1, 'blockedId': 1}", unique = true)
@CompoundIndex(name = "blocker_list", def = "{'blockerId': 1, 'createdAt': -1, '_id': -1}")
@Getter
@Setter
@NoArgsConstructor
public class Block {

     @Id
     private String id;

     private String blockerId;

     @Indexed
     private String blockedId;

     private Instant createdAt;

     public Block(String blockerId, String blockedId, Instant createdAt) {
          this.blockerId = blockerId;
          this.blockedId = blockedId;
          this.createdAt = createdAt;
     }
}
