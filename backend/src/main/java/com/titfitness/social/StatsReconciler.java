package com.titfitness.social;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.bson.Document;
import org.springframework.data.mongodb.core.BulkOperations;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.titfitness.exercise.Exercise;
import com.titfitness.food.Food;
import com.titfitness.social.follow.Follow;
import com.titfitness.social.follow.FollowStatus;
import com.titfitness.user.User;
import com.titfitness.user.UserStats;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * Recomputes every user's {@code stats} from the source data (follows, likes on foods and exercises) with a few
 * aggregations. The counters are kept up to date with $inc as things happen; this only repairs drift, e.g. after
 * a crash between two writes or data changed by hand. Runs every night and after loading demo data. Needs no
 * transaction, so it works on the standalone MongoDB of docker-compose.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class StatsReconciler {

     private final MongoTemplate mongoTemplate;

     @Scheduled(cron = "${app.stats.reconcile-cron:0 30 3 * * *}", zone = "${app.time-zone:Asia/Ho_Chi_Minh}")
     public void nightly() {
          int fixed = reconcile();
          log.info("Stats reconciled: {} user(s) corrected", fixed);
     }

     /** @return how many users had a counter that differed */
     public int reconcile() {
          String follows = mongoTemplate.getCollectionName(Follow.class);
          Map<String, Long> followers = countBy(follows, "$followeeId", activeFollows());
          Map<String, Long> following = countBy(follows, "$followerId", activeFollows());
          Map<String, Long> likes = new HashMap<>();
          for (Class<?> type : List.of(Food.class, Exercise.class)) {
               sumLikes(mongoTemplate.getCollectionName(type)).forEach((user, n) -> likes.merge(user, n, Long::sum));
          }

          Query allUsers = new Query();
          allUsers.fields().include("stats");
          BulkOperations bulk = mongoTemplate.bulkOps(BulkOperations.BulkMode.UNORDERED, User.class);
          int fixed = 0;
          for (User user : mongoTemplate.find(allUsers, User.class)) {
               long f = followers.getOrDefault(user.getId(), 0L);
               long g = following.getOrDefault(user.getId(), 0L);
               long l = likes.getOrDefault(user.getId(), 0L);
               UserStats stats = UserStats.of(user);
               if (stats.getFollowers() != f || stats.getFollowing() != g
                         || stats.getLikesReceived() != l) {
                    bulk.updateOne(Query.query(Criteria.where("_id").is(user.getId())), new Update()
                              .set("stats.followers", f).set("stats.following", g).set("stats.likesReceived", l));
                    fixed++;
               }
          }
          if (fixed > 0) {
               bulk.execute();
          }
          return fixed;
     }

     private static Document activeFollows() {
          return new Document("status", FollowStatus.ACTIVE.name());
     }

     private Map<String, Long> countBy(String collection, String key, Document match) {
          return group(collection, List.of(new Document("$match", match),
                    new Document("$group", new Document("_id", key).append("n", new Document("$sum", 1)))));
     }

     private Map<String, Long> sumLikes(String collection) {
          return group(collection, List.of(new Document("$group", new Document("_id", "$userID")
                    .append("n", new Document("$sum", new Document("$size", new Document("$ifNull", List.of("$likes", List.of()))))))));
     }

     private Map<String, Long> group(String collection, List<Document> pipeline) {
          Map<String, Long> result = new HashMap<>();
          mongoTemplate.getCollection(collection).aggregate(pipeline).forEach(doc -> {
               Object id = doc.get("_id");
               if (id != null) {
                    result.put(id.toString(), ((Number) doc.get("n")).longValue());
               }
          });
          return result;
     }
}
