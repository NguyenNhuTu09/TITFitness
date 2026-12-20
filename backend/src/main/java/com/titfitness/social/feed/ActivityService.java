package com.titfitness.social.feed;

import java.time.Clock;
import java.time.Instant;

import org.bson.Document;
import org.springframework.data.mongodb.core.BulkOperations;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import com.titfitness.common.visibility.Visibility;
import com.titfitness.exercise.Exercise;
import com.titfitness.food.Food;
import com.titfitness.plan.Plan;
import com.titfitness.social.ContentType;

import lombok.RequiredArgsConstructor;

/**
 * Keeps the {@code activities} collection in step with the content: called after a food, exercise or plan is
 * created, changed or deleted. Each call is a single upsert or delete keyed by (type, refId), so repeating it is
 * harmless.
 */
@Service
@RequiredArgsConstructor
public class ActivityService {

     private final MongoTemplate mongoTemplate;
     private final Clock clock;

     /**
      * Records that the item is shared with this visibility. PRIVATE removes it from the feed; the first time it
      * becomes visible it is posted now (or at {@code at} when given).
      */
     public void shared(ContentType type, String refId, String actorId, Visibility visibility, Instant at) {
          if (visibility == null || visibility == Visibility.PRIVATE) {
               removed(type, refId);
               return;
          }
          mongoTemplate.upsert(key(type, refId),
                    new Update().set("visibility", visibility)
                              .setOnInsert("actorId", actorId)
                              .setOnInsert("createdAt", at != null ? at : Instant.now(clock)),
                    Activity.class);
     }

     public void removed(ContentType type, String refId) {
          mongoTemplate.remove(key(type, refId), Activity.class);
     }

     /**
      * Rebuilds every activity from the content, dated when each item was created. For demo data, and once for a
      * database that had content before the feed existed. Items without a visibility keep their old meaning
      * (foods and exercises public, plans private).
      *
      * @return how many activities were written
      */
     public int rebuild() {
          mongoTemplate.remove(new Query(), Activity.class);
          BulkOperations bulk = mongoTemplate.bulkOps(BulkOperations.BulkMode.UNORDERED, Activity.class);
          int count = 0;
          count += collect(bulk, Food.class, "userID", ContentType.FOOD, Visibility.PUBLIC);
          count += collect(bulk, Exercise.class, "userID", ContentType.EXERCISE, Visibility.PUBLIC);
          count += collect(bulk, Plan.class, "userId", ContentType.PLAN, Visibility.PRIVATE);
          if (count > 0) {
               bulk.execute();
          }
          return count;
     }

     private int collect(BulkOperations bulk, Class<?> type, String authorField, ContentType contentType,
               Visibility missingAs) {
          int count = 0;
          String collection = mongoTemplate.getCollectionName(type);
          for (Document doc : mongoTemplate.getCollection(collection).find()
                    .projection(new Document(authorField, 1).append("visibility", 1).append("createdAt", 1))) {
               String stored = doc.getString("visibility");
               Visibility visibility = stored == null ? missingAs : Visibility.valueOf(stored);
               if (visibility == Visibility.PRIVATE || doc.get(authorField) == null) {
                    continue;
               }
               Activity activity = new Activity();
               activity.setActorId(doc.get(authorField).toString());
               activity.setType(contentType);
               activity.setRefId(doc.get("_id").toString());
               activity.setVisibility(visibility);
               java.util.Date created = doc.getDate("createdAt");
               activity.setCreatedAt(created == null ? Instant.now(clock) : created.toInstant());
               bulk.insert(activity);
               count++;
          }
          return count;
     }

     private static Query key(ContentType type, String refId) {
          return Query.query(Criteria.where("type").is(type).and("refId").is(refId));
     }

}
