package com.titfitness.notification;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.titfitness.common.security.CurrentUser;
import com.titfitness.common.web.CursorPage;
import com.titfitness.notification.dto.MarkReadRequest;
import com.titfitness.notification.dto.NotificationResponse;
import com.titfitness.notification.dto.UnreadCount;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/** The caller's notifications (contract phase 4). New ones are also pushed over the WebSocket at /ws. */
@RestController
@RequestMapping("/api/v1/notifications")
@RequiredArgsConstructor
public class NotificationController {

     private final NotificationService notificationService;

     @GetMapping
     public CursorPage<NotificationResponse> list(
               @RequestParam(required = false) String cursor,
               @RequestParam(defaultValue = "20") int size,
               @AuthenticationPrincipal Jwt jwt) {
          return notificationService.list(CurrentUser.from(jwt).id(), cursor, size);
     }

     @GetMapping("/unread-count")
     public UnreadCount unreadCount(@AuthenticationPrincipal Jwt jwt) {
          return new UnreadCount(notificationService.unreadCount(CurrentUser.from(jwt).id()));
     }

     /** Marks the given notifications read; no ids (or an empty list) marks all. */
     @PostMapping("/read")
     @ResponseStatus(HttpStatus.NO_CONTENT)
     public void markRead(@Valid @RequestBody(required = false) MarkReadRequest request,
               @AuthenticationPrincipal Jwt jwt) {
          notificationService.markRead(CurrentUser.from(jwt).id(), request == null ? null : request.ids());
     }
}
