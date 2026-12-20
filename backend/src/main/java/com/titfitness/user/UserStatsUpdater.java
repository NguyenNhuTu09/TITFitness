package com.titfitness.user;

import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Component;

import lombok.RequiredArgsConstructor;

/** Atomic $inc on {@link UserStats}; a decrement never takes a counter below 0. */
@Component
@RequiredArgsConstructor
public class UserStatsUpdater {

     public static final String FOLLOWERS = "stats.followers";
     public static final String FOLLOWING = "stats.following";
     public static final String LIKES_RECEIVED = "stats.likesReceived";

     private final MongoTemplate mongoTemplate;

     public void add(String userId, String field, long delta) {
          if (userId == null || delta == 0) {
               return;
          }
          Criteria criteria = Criteria.where("_id").is(userId);
          if (delta < 0) {
               criteria = criteria.and(field).gte(-delta);
          }
          mongoTemplate.updateFirst(Query.query(criteria), new Update().inc(field, delta), User.class);
     }
}
