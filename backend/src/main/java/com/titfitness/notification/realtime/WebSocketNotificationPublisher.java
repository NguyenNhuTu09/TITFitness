package com.titfitness.notification.realtime;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

import com.titfitness.notification.Notification;
import com.titfitness.notification.NotificationPublisher;
import com.titfitness.notification.NotificationService;
import com.titfitness.notification.dto.NotificationPush;

import lombok.RequiredArgsConstructor;

/** Pushes each new notification, with the new unread count, to every open socket of its recipient. */
@Component
@RequiredArgsConstructor
public class WebSocketNotificationPublisher implements NotificationPublisher {

     private final SimpMessagingTemplate messagingTemplate;
     private final NotificationService notificationService;

     @Override
     public void publish(Notification notification) {
          NotificationPush push = new NotificationPush(notificationService.response(notification),
                    notificationService.unreadCount(notification.getRecipientId()));
          messagingTemplate.convertAndSendToUser(notification.getRecipientId(), WebSocketConfig.NOTIFICATIONS, push);
     }
}
