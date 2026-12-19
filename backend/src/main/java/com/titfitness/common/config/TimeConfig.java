package com.titfitness.common.config;

import java.time.Clock;
import java.time.ZoneId;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * The clock for "today" (body logs, ages, later daily stats). Uses the users' time zone, not the server's,
 * so a weight logged at 6 AM in Vietnam is not stored on the previous day by a server running in UTC.
 */
@Configuration(proxyBeanMethods = false)
public class TimeConfig {

     @Bean
     Clock clock(@Value("${app.time-zone:Asia/Ho_Chi_Minh}") String zone) {
          return Clock.system(ZoneId.of(zone));
     }
}
