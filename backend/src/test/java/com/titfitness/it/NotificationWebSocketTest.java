package com.titfitness.it;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.lang.reflect.Type;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.messaging.converter.StringMessageConverter;
import org.springframework.messaging.simp.stomp.StompFrameHandler;
import org.springframework.messaging.simp.stomp.StompHeaders;
import org.springframework.messaging.simp.stomp.StompSession;
import org.springframework.messaging.simp.stomp.StompSessionHandlerAdapter;
import org.springframework.scheduling.concurrent.ThreadPoolTaskScheduler;
import org.springframework.web.socket.WebSocketHttpHeaders;
import org.springframework.web.socket.client.standard.StandardWebSocketClient;
import org.springframework.web.socket.messaging.WebSocketStompClient;

import com.jayway.jsonpath.JsonPath;
import com.titfitness.support.MongoTestcontainersConfig;

/**
 * The real-time channel end to end, over a real port: STOMP CONNECT with the access token, subscription to
 * /user/queue/notifications, and a push when someone follows the user.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
          properties = { "app.mongodb.ensure-indexes=true" })
@Import(MongoTestcontainersConfig.class)
class NotificationWebSocketTest {

     @LocalServerPort
     private int port;

     @Autowired
     private MongoTemplate mongoTemplate;

     private final HttpClient http = HttpClient.newBuilder().proxy(HttpClient.Builder.NO_PROXY).build();
     private WebSocketStompClient stomp;

     @BeforeEach
     void setUp() {
          mongoTemplate.getCollectionNames().forEach(c -> mongoTemplate.getCollection(c).deleteMany(new org.bson.Document()));
          stomp = new WebSocketStompClient(new StandardWebSocketClient());
          // Pushes are JSON; read them as text and check them with JsonPath.
          stomp.setMessageConverter(new StringMessageConverter() {
               @Override
               protected boolean supportsMimeType(org.springframework.messaging.MessageHeaders headers) {
                    return true;
               }
          });
          ThreadPoolTaskScheduler scheduler = new ThreadPoolTaskScheduler();
          scheduler.initialize();
          stomp.setTaskScheduler(scheduler);
          stomp.setDefaultHeartbeat(new long[] { 10_000, 10_000 });
     }

     @AfterEach
     void tearDown() {
          stomp.stop();
     }

     @Test
     void newNotificationIsPushedToTheRecipientOnly() throws Exception {
          String an = register("An", "an@example.com");
          String binh = register("Binh", "binh@example.com");
          String anId = JsonPath.read(call("GET", "/api/v1/users/me", an, null), "$.id");

          BlockingQueue<String> anInbox = subscribe(an);
          BlockingQueue<String> binhInbox = subscribe(binh);

          call("PUT", "/api/v1/users/" + anId + "/follow", binh, null);

          String push = anInbox.poll(10, TimeUnit.SECONDS);
          assertThat(push).as("push to the followee").isNotNull();
          assertThat((String) JsonPath.read(push, "$.notification.type")).isEqualTo("FOLLOW");
          assertThat((String) JsonPath.read(push, "$.notification.actor.userName")).isEqualTo("binh");
          assertThat((Integer) JsonPath.read(push, "$.unreadCount")).isEqualTo(1);
          assertThat(binhInbox.poll(500, TimeUnit.MILLISECONDS)).isNull();
     }

     @Test
     void connectWithoutAValidTokenIsRefused() {
          assertThatThrownBy(() -> connect("not-a-token").get(5, TimeUnit.SECONDS))
                    .isInstanceOf(java.util.concurrent.ExecutionException.class);
          assertThatThrownBy(() -> connect(null).get(5, TimeUnit.SECONDS))
                    .isInstanceOf(java.util.concurrent.ExecutionException.class);
     }

     private BlockingQueue<String> subscribe(String token) throws Exception {
          StompSession session = connect(token).get(5, TimeUnit.SECONDS);
          BlockingQueue<String> inbox = new LinkedBlockingQueue<>();
          session.subscribe("/user/queue/notifications", new StompFrameHandler() {
               @Override
               public Type getPayloadType(StompHeaders headers) {
                    return String.class;
               }

               @Override
               public void handleFrame(StompHeaders headers, Object payload) {
                    inbox.add((String) payload);
               }
          });
          Thread.sleep(200); // let the SUBSCRIBE reach the broker
          return inbox;
     }

     private java.util.concurrent.CompletableFuture<StompSession> connect(String token) {
          StompHeaders connectHeaders = new StompHeaders();
          if (token != null) {
               connectHeaders.add("Authorization", "Bearer " + token);
          }
          return stomp.connectAsync(URI.create("ws://localhost:" + port + "/ws"), new WebSocketHttpHeaders(),
                    connectHeaders, new StompSessionHandlerAdapter() {
                    });
     }

     private String register(String name, String email) throws Exception {
          String body = """
                    {"lastFirstName":"%s","email":"%s","password":"Secret@123","userName":"%s"}
                    """.formatted(name, email, name.toLowerCase());
          return JsonPath.read(call("POST", "/api/v1/auth/register", null, body), "$.accessToken");
     }

     private String call(String method, String path, String token, String body) throws Exception {
          HttpRequest.Builder request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                    .header("Content-Type", "application/json")
                    .method(method, body == null ? HttpRequest.BodyPublishers.noBody()
                              : HttpRequest.BodyPublishers.ofString(body));
          if (token != null) {
               request.header("Authorization", "Bearer " + token);
          }
          HttpResponse<String> response = http.send(request.build(), HttpResponse.BodyHandlers.ofString());
          assertThat(response.statusCode()).as(method + " " + path + ": " + response.body()).isLessThan(300);
          return response.body();
     }
}
