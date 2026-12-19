package com.titfitness.common.web;

import java.util.List;
import java.util.function.Function;

import org.springframework.data.domain.Page;

/**
 * One page of a list. A stable JSON shape of our own, instead of serializing Spring's {@code PageImpl},
 * whose structure is an implementation detail.
 *
 * @param page       zero-based page number
 * @param totalItems number of items that match, over all pages
 */
public record PageResponse<T>(List<T> items, int page, int size, long totalItems, int totalPages, boolean hasNext) {

     public static <S, T> PageResponse<T> from(Page<S> page, Function<List<S>, List<T>> mapper) {
          return new PageResponse<>(mapper.apply(page.getContent()), page.getNumber(), page.getSize(),
                    page.getTotalElements(), page.getTotalPages(), page.hasNext());
     }
}
