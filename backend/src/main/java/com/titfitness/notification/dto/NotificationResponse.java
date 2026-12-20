package com.titfitness.notification.dto;

import java.time.Instant;

import com.titfitness.notification.Notification;
import com.titfitness.notification.NotificationType;
import com.titfitness.user.dto.PublicUserResponse;

public record NotificationResponse(
          String id,
          NotificationType type,
          PublicUserResponse actor,
          Notification.Target target,
          boolean read,
          Instant createdAt) {

     public static NotificationResponse from(Notification notification, PublicUserResponse actor) {
          return new NotificationResponse(notification.getId(), notification.getType(), actor, notification.getTarget(),
                    notification.isRead(), notification.getCreatedAt());
     }
}
