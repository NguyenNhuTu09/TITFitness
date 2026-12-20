package com.titfitness.notification.realtime;

import org.springframework.beans.factory.DisposableBean;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.scheduling.concurrent.ThreadPoolTaskScheduler;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

import com.titfitness.common.config.CorsProperties;

import lombok.RequiredArgsConstructor;

/**
 * STOMP 1.2 over a plain WebSocket at {@code /ws} (no SockJS), for pushing new notifications to
 * {@code /user/queue/notifications}. The access token goes in the CONNECT frame ({@link StompAuthInterceptor}),
 * because browsers cannot set headers on the WebSocket handshake.
 *
 * <p>The broker is Spring's in-memory simple broker: enough for one backend instance. With several instances, a
 * notification made on one would not reach a socket held by another; then switch to
 * {@code registry.enableStompBrokerRelay(...)} with RabbitMQ (or ActiveMQ) as the shared broker.
 */
@Configuration(proxyBeanMethods = false)
@EnableWebSocketMessageBroker
@RequiredArgsConstructor
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer, DisposableBean {

     public static final String ENDPOINT = "/ws";
     public static final String NOTIFICATIONS = "/queue/notifications";
     private static final long[] HEARTBEAT = { 10_000, 10_000 };

     private final CorsProperties cors;
     private final StompAuthInterceptor authInterceptor;
     private ThreadPoolTaskScheduler heartbeats;

     @Override
     public void registerStompEndpoints(StompEndpointRegistry registry) {
          registry.addEndpoint(ENDPOINT).setAllowedOrigins(cors.allowedOrigins().toArray(String[]::new));
     }

     @Override
     public void configureMessageBroker(MessageBrokerRegistry registry) {
          registry.enableSimpleBroker("/queue")
                    .setHeartbeatValue(HEARTBEAT)
                    .setTaskScheduler(heartbeatScheduler());
          registry.setUserDestinationPrefix("/user");
          registry.setApplicationDestinationPrefixes("/app");
     }

     @Override
     public void configureClientInboundChannel(ChannelRegistration registration) {
          registration.interceptors(authInterceptor);
     }

     /**
      * Own scheduler for the heartbeats, not a bean: a TaskScheduler bean would replace the one Spring Boot sets up
      * for {@code @Scheduled} jobs.
      */
     private ThreadPoolTaskScheduler heartbeatScheduler() {
          if (heartbeats == null) {
               heartbeats = new ThreadPoolTaskScheduler();
               heartbeats.setPoolSize(1);
               heartbeats.setThreadNamePrefix("ws-heartbeat-");
               heartbeats.initialize();
          }
          return heartbeats;
     }

     @Override
     public void destroy() {
          if (heartbeats != null) {
               heartbeats.shutdown();
          }
     }
}
