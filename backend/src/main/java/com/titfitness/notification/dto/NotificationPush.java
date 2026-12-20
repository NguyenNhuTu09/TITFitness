package com.titfitness.notification.dto;

/** Body of a WebSocket message on /user/queue/notifications. */
public record NotificationPush(NotificationResponse notification, long unreadCount) {
}
