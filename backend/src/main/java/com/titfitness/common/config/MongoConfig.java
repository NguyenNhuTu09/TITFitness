package com.titfitness.common.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.mongodb.config.EnableMongoAuditing;
import org.springframework.data.mongodb.core.convert.MongoCustomConversions;

/**
 * - Fills {@code @CreatedDate} / {@code @LastModifiedDate} fields automatically.
 * - Uses the MongoDB driver's java.time codecs, which store a {@code LocalDate} as midnight UTC.
 *   Spring Data's default converters use the server's time zone instead, so the same date could be
 *   stored differently depending on where the app runs.
 */
@Configuration
@EnableMongoAuditing
public class MongoConfig {

     @Bean
     MongoCustomConversions mongoCustomConversions() {
          return MongoCustomConversions.create(adapter -> adapter.useNativeDriverJavaTimeCodecs());
     }
}
