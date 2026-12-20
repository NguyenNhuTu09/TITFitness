package com.titfitness.notification;

import java.util.List;

import org.springframework.context.event.EventListener;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

import com.titfitness.common.reaction.Reaction;
import com.titfitness.common.reaction.ReactionChanged;
import com.titfitness.exercise.Exercise;
import com.titfitness.food.Food;
import com.titfitness.plan.Plan;
import com.titfitness.social.ContentType;
import com.titfitness.social.event.SocialEvents;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * Turns social events into notifications on a background thread, so the request that caused them (follow, like,
 * copy) does not wait for it. A failure is logged and never reaches that request.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class NotificationListener {

     private final NotificationService notifications;
     private final MongoTemplate mongoTemplate;
     private final List<NotificationPublisher> publishers;

     @Async
     @EventListener
     public void on(SocialEvents.Followed event) {
          notify(event.followeeId(), event.request() ? NotificationType.FOLLOW_REQUEST : NotificationType.FOLLOW,
                    event.followerId(), null);
     }

     @Async
     @EventListener
     public void on(SocialEvents.FollowAccepted event) {
          notify(event.requesterId(), NotificationType.FOLLOW_ACCEPTED, event.accepterId(), null);
     }

     @Async
     @EventListener
     public void on(ReactionChanged event) {
          if (event.reaction() != Reaction.LIKE || !event.on()) {
               return;
          }
          if (event.itemType() == Food.class) {
               Food food = mongoTemplate.findById(event.itemId(), Food.class);
               if (food != null) {
                    notify(event.authorId(), NotificationType.LIKE_FOOD, event.userId(),
                              new Notification.Target(ContentType.FOOD, food.getId(), food.getNameFood(), food.getImageFood()));
               }
          } else if (event.itemType() == Exercise.class) {
               Exercise exercise = mongoTemplate.findById(event.itemId(), Exercise.class);
               if (exercise != null) {
                    notify(event.authorId(), NotificationType.LIKE_EXERCISE, event.userId(),
                              new Notification.Target(ContentType.EXERCISE, exercise.getId(), exercise.getNameExer(),
                                        exercise.getImageExer()));
               }
          }
     }

     @Async
     @EventListener
     public void on(SocialEvents.PlanCopied event) {
          Plan plan = mongoTemplate.findById(event.planId(), Plan.class);
          if (plan != null) {
               notify(event.ownerId(), NotificationType.PLAN_COPIED, event.copierId(),
                         new Notification.Target(ContentType.PLAN, plan.getId(), plan.getPlanName(), null));
          }
     }

     private void notify(String recipientId, NotificationType type, String actorId, Notification.Target target) {
          try {
               notifications.create(recipientId, type, actorId, target).ifPresent(saved -> publishers.forEach(p -> {
                    try {
                         p.publish(saved);
                    } catch (RuntimeException e) {
                         log.warn("Could not push notification {} in real time", saved.getId(), e);
                    }
               }));
          } catch (RuntimeException e) {
               log.error("Could not store a {} notification for {}", type, recipientId, e);
          }
     }
}
