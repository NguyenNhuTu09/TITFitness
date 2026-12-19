package com.titfitness.common.web;

import org.springframework.data.domain.PageRequest;

/** Limits for {@code page} and {@code size} query parameters shared by every paged endpoint. */
public final class PageParams {

     public static final String DEFAULT_SIZE = "20";
     public static final int MAX_SIZE = 100;

     private PageParams() {
     }

     public static PageRequest of(int page, int size) {
          if (page < 0) {
               throw new IllegalArgumentException("page must be 0 or more");
          }
          if (size < 1 || size > MAX_SIZE) {
               throw new IllegalArgumentException("size must be between 1 and " + MAX_SIZE);
          }
          return PageRequest.of(page, size);
     }
}
