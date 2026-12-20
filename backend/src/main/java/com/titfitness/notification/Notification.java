package com.titfitness.notification;

import java.time.Instant;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import com.titfitness.social.ContentType;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** "actor did something that concerns recipient". Deleted by MongoDB 90 days after it was created. */
@Document(collection = "notifications")
@CompoundIndex(name = "recipient_created", def = "{'recipientId': 1, 'createdAt': -1, '_id': -1}")
@CompoundIndex(name = "recipient_read", def = "{'recipientId': 1, 'read': 1}")
@Getter
@Setter
@NoArgsConstructor
public class Notification {

     @Id
     private String id;

     private String recipientId;
     private NotificationType type;
     private String actorId;

     /** The food, exercise or plan concerned; {@code null} for follow notifications. */
     private Target target;

     private boolean read;

     @Indexed(name = "created_ttl", expireAfter = "90d")
     private Instant createdAt;

     /** Title and image are copied when the notification is made, so the list needs no extra lookups. */
     public record Target(ContentType type, String id, String title, String image) {
     }
}
