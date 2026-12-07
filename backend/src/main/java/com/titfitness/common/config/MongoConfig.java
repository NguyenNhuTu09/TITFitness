package com.titfitness.common.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.data.mongodb.config.EnableMongoAuditing;

/** Fills {@code @CreatedDate} / {@code @LastModifiedDate} fields automatically. */
@Configuration
@EnableMongoAuditing
public class MongoConfig {
}
