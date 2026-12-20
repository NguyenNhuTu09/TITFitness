package com.titfitness.notification;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import com.titfitness.common.web.Cursor;
import com.titfitness.common.web.CursorPage;
import com.titfitness.notification.dto.NotificationResponse;
import com.titfitness.social.block.Blocks;
import com.titfitness.user.UserService;
import com.titfitness.user.dto.PublicUserResponse;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class NotificationService {

     /** The same actor doing the same thing to the same target again within this time makes no new notification. */
     static final Duration DEDUPE_WINDOW = Duration.ofHours(1);

     private final MongoTemplate mongoTemplate;
     private final UserService userService;
     private final Blocks blocks;
     private final Clock clock;

     /**
      * Stores a notification unless it concerns the actor themselves, the recipient blocked the actor, or the same
      * one was made within the last hour (e.g. like, unlike, like again).
      *
      * @return the stored notification, or empty when none was made
      */
     public Optional<Notification> create(String recipientId, NotificationType type, String actorId,
               Notification.Target target) {
          if (recipientId == null || recipientId.equals(actorId) || blocks.between(recipientId, actorId)) {
               return Optional.empty();
          }
          Instant now = Instant.now(clock);
          Criteria same = Criteria.where("recipientId").is(recipientId).and("type").is(type).and("actorId").is(actorId)
                    .and("createdAt").gt(now.minus(DEDUPE_WINDOW));
          if (target != null) {
               same = same.and("target.id").is(target.id());
          }
          if (mongoTemplate.exists(Query.query(same), Notification.class)) {
               return Optional.empty();
          }
          Notification notification = new Notification();
          notification.setRecipientId(recipientId);
          notification.setType(type);
          notification.setActorId(actorId);
          notification.setTarget(target);
          notification.setCreatedAt(now);
          return Optional.of(mongoTemplate.insert(notification));
     }

     public CursorPage<NotificationResponse> list(String userId, String cursorValue, int size) {
          CursorPage.checkSize(size);
          Cursor cursor = Cursor.decode(cursorValue);
          Criteria criteria = Criteria.where("recipientId").is(userId);
          if (cursor != null) {
               criteria = new Criteria().andOperator(criteria, cursor.after("createdAt"));
          }
          List<Notification> found = mongoTemplate.find(Query.query(criteria)
                    .with(Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("_id"))).limit(size + 1),
                    Notification.class);
          return CursorPage.of(found, size, Notification::getCreatedAt, Notification::getId, this::responses);
     }

     public long unreadCount(String userId) {
          return mongoTemplate.count(Query.query(Criteria.where("recipientId").is(userId).and("read").is(false)),
                    Notification.class);
     }

     /** Marks the given notifications of the user read, or all of them when {@code ids} is empty. */
     public void markRead(String userId, List<String> ids) {
          Criteria criteria = Criteria.where("recipientId").is(userId).and("read").is(false);
          if (ids != null && !ids.isEmpty()) {
               criteria = criteria.and("_id").in(ids);
          }
          mongoTemplate.updateMulti(Query.query(criteria), new Update().set("read", true), Notification.class);
     }

     public NotificationResponse response(Notification notification) {
          return responses(List.of(notification)).getFirst();
     }

     private List<NotificationResponse> responses(List<Notification> notifications) {
          Map<String, PublicUserResponse> actors = userService.publicProfiles(
                    notifications.stream().map(Notification::getActorId).toList());
          return notifications.stream()
                    .map(n -> NotificationResponse.from(n, actors.get(n.getActorId())))
                    .toList();
     }
}
