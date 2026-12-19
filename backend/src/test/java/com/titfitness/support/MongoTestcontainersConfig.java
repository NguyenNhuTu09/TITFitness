package com.titfitness.support;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.testcontainers.mongodb.MongoDBContainer;
import org.testcontainers.utility.DockerImageName;

/**
 * A real MongoDB (same major version as production and docker-compose) in Docker. Spring starts it once per
 * test context and points spring.mongodb.* at it through {@link ServiceConnection}.
 */
@TestConfiguration(proxyBeanMethods = false)
public class MongoTestcontainersConfig {

     @Bean
     @ServiceConnection
     MongoDBContainer mongoDbContainer() {
          return new MongoDBContainer(DockerImageName.parse("mongo:8"));
     }
}
