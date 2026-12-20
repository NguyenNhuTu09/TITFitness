package com.titfitness.common.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.util.List;

import org.junit.jupiter.api.Test;

class CursorTest {

     @Test
     void roundTrips() {
          Cursor cursor = new Cursor(Instant.parse("2026-12-20T03:04:05.678Z"), "6765a1b2c3d4e5f601234567");
          assertThat(Cursor.decode(cursor.encode())).isEqualTo(cursor);
          assertThat(cursor.encode()).doesNotContain("=", "+", "/");
     }

     @Test
     void missingCursorMeansFirstPage() {
          assertThat(Cursor.decode(null)).isNull();
          assertThat(Cursor.decode(" ")).isNull();
     }

     @Test
     void rejectsCursorsItDidNotMake() {
          for (String bad : List.of("abc", "!!!", "MTIz", "fGlk", "eHx5")) { // "123", "|id", "x|y"
               assertThatThrownBy(() -> Cursor.decode(bad)).isInstanceOf(IllegalArgumentException.class);
          }
     }

     @Test
     void pageKeepsSizeItemsAndPointsAfterTheLastKeptOne() {
          record Row(Instant at, String id) {
          }
          Instant t = Instant.parse("2026-12-20T00:00:00Z");
          List<Row> fetched = List.of(new Row(t, "c"), new Row(t, "b"), new Row(t.minusSeconds(1), "a"));
          CursorPage<String> page = CursorPage.of(fetched, 2, Row::at, Row::id, rows -> rows.stream().map(Row::id).toList());
          assertThat(page.items()).containsExactly("c", "b");
          assertThat(page.hasNext()).isTrue();
          assertThat(Cursor.decode(page.nextCursor())).isEqualTo(new Cursor(t, "b"));

          CursorPage<String> last = CursorPage.of(fetched, 3, Row::at, Row::id,
                    rows -> rows.stream().map(Row::id).toList());
          assertThat(last.hasNext()).isFalse();
          assertThat(last.nextCursor()).isNull();
     }

     @Test
     void sizeIsLimited() {
          assertThatThrownBy(() -> CursorPage.checkSize(0)).isInstanceOf(IllegalArgumentException.class);
          assertThatThrownBy(() -> CursorPage.checkSize(51)).isInstanceOf(IllegalArgumentException.class);
          assertThat(CursorPage.checkSize(50)).isEqualTo(50);
     }
}
