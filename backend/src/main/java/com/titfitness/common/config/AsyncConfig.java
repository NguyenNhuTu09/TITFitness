package com.titfitness.common.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;

/** Runs {@code @Async} listeners (notifications) on Spring Boot's task executor, off the request thread. */
@Configuration(proxyBeanMethods = false)
@EnableAsync
public class AsyncConfig {
}
