package com.titfitness.common.web;

import java.time.Instant;
import java.util.List;
import java.util.function.Function;

/**
 * One page of a list paged by cursor (follows, feed, notifications): newest first, stable while new items are
 * added at the top, unlike page numbers.
 *
 * @param nextCursor send it back as {@code cursor} for the next page; {@code null} on the last page
 */
public record CursorPage<T>(List<T> items, String nextCursor, boolean hasNext) {

     public static final int DEFAULT_SIZE = 20;
     public static final int MAX_SIZE = 50;

     public static int checkSize(int size) {
          if (size < 1 || size > MAX_SIZE) {
               throw new IllegalArgumentException("size must be between 1 and " + MAX_SIZE);
          }
          return size;
     }

     /**
      * Builds a page from up to {@code size + 1} fetched items: the extra one only tells that there is a next page.
      *
      * @param createdAt and {@code id} read the sort key of an item, for the next cursor
      * @param mapper    turns the kept items into response items (in one batch, to avoid N+1 lookups)
      */
     public static <S, T> CursorPage<T> of(List<S> fetched, int size, Function<S, Instant> createdAt,
               Function<S, String> id, Function<List<S>, List<T>> mapper) {
          boolean hasNext = fetched.size() > size;
          List<S> kept = hasNext ? fetched.subList(0, size) : fetched;
          String next = null;
          if (hasNext) {
               S last = kept.getLast();
               next = new Cursor(createdAt.apply(last), id.apply(last)).encode();
          }
          return new CursorPage<>(mapper.apply(kept), next, hasNext);
     }
}
