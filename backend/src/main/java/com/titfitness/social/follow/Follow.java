package com.titfitness.social.follow;

import java.time.Instant;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * "follower follows followee". A collection of its own rather than an array in the user document, because a user
 * can have any number of followers (no 16 MB document limit, no array rewritten on every follow).
 * The unique index makes following twice impossible, even with two requests at the same time.
 */
@Document(collection = "follows")
@CompoundIndex(name = "follower_followee", def = "{'followerId': 1, 'followeeId': 1}", unique = true)
/** Followers of a user, newest first (and follow requests to a user). */
@CompoundIndex(name = "followee_list", def = "{'followeeId': 1, 'status': 1, 'createdAt': -1, '_id': -1}")
/** Accounts a user follows, newest first. */
@CompoundIndex(name = "follower_list", def = "{'followerId': 1, 'status': 1, 'createdAt': -1, '_id': -1}")
@Getter
@Setter
@NoArgsConstructor
public class Follow {

     @Id
     private String id;

     private String followerId;
     private String followeeId;
     private FollowStatus status;

     /** When the follow started (for a request: when it was sent; accepting sets it again). */
     private Instant createdAt;

     public Follow(String followerId, String followeeId, FollowStatus status, Instant createdAt) {
          this.followerId = followerId;
          this.followeeId = followeeId;
          this.status = status;
          this.createdAt = createdAt;
     }
}
