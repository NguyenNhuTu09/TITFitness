package com.titfitness.social.event;

import com.titfitness.social.ContentType;

/** Things that happened, published after they are stored; the notification listener turns them into notifications. */
public final class SocialEvents {

     private SocialEvents() {
     }

     /** A follow was created; {@code request} when it waits for the followee's answer (private account). */
     public record Followed(String followerId, String followeeId, boolean request) {
     }

     /** {@code accepterId} accepted the follow request of {@code requesterId}. */
     public record FollowAccepted(String requesterId, String accepterId) {
     }

     /** Someone copied another user's plan. */
     public record PlanCopied(String planId, String ownerId, String copierId) {
     }
}
