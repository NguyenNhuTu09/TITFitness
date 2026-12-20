package com.titfitness.notification.realtime;

import java.util.List;

import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessageDeliveryException;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.stereotype.Component;

import lombok.RequiredArgsConstructor;

/**
 * Authenticates a STOMP connection with the access token in the CONNECT frame's {@code Authorization: Bearer}
 * header, checked by the same {@link JwtDecoder} as the REST API. A missing, invalid or expired token is refused:
 * the client gets an ERROR frame and the socket closes, so it refreshes the token and reconnects.
 * The session's user name is the user id, which is what {@code convertAndSendToUser} addresses.
 *
 * <p>Clients may only subscribe to their own {@code /user/...} queues and may not send messages.
 */
@Component
@RequiredArgsConstructor
public class StompAuthInterceptor implements ChannelInterceptor {

     private final JwtDecoder jwtDecoder;

     @Override
     public Message<?> preSend(Message<?> message, MessageChannel channel) {
          StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
          if (accessor == null || accessor.getCommand() == null) {
               return message;
          }
          StompCommand command = accessor.getCommand();
          if (command == StompCommand.CONNECT) {
               accessor.setUser(authenticate(accessor.getNativeHeader("Authorization")));
          } else if (command == StompCommand.SUBSCRIBE) {
               String destination = accessor.getDestination();
               if (accessor.getUser() == null || destination == null || !destination.startsWith("/user/")) {
                    throw new MessageDeliveryException("You can only subscribe to /user/queue/notifications");
               }
          } else if (command == StompCommand.SEND) {
               throw new MessageDeliveryException("This socket only delivers notifications");
          }
          return message;
     }

     private UsernamePasswordAuthenticationToken authenticate(List<String> headers) {
          String header = headers == null || headers.isEmpty() ? null : headers.getFirst();
          if (header == null || !header.regionMatches(true, 0, "Bearer ", 0, 7)) {
               throw new MessageDeliveryException("Missing access token: send 'Authorization: Bearer <token>' in CONNECT");
          }
          try {
               Jwt jwt = jwtDecoder.decode(header.substring(7).trim());
               return new UsernamePasswordAuthenticationToken(jwt.getSubject(), null, List.of());
          } catch (JwtException e) {
               throw new MessageDeliveryException("Invalid or expired access token");
          }
     }
}
