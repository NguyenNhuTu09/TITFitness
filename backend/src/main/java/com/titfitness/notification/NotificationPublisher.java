package com.titfitness.notification;

/** Delivers a stored notification in real time (WebSocket); REST stays the source of truth. */
public interface NotificationPublisher {

     void publish(Notification notification);
}
