package com.truncgil.isg.activity.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import org.junit.jupiter.api.Test;

class TimelineCursorTest {

    @Test
    void writesAndReadsBackTheSamePosition() {
        TimelineCursor cursor = new TimelineCursor(Instant.parse("2026-12-08T10:15:30.123456Z"), 42);

        assertThat(cursor.toString()).isEqualTo("2026-12-08T10:15:30.123456Z_42");
        assertThat(TimelineCursor.parse(cursor.toString())).isEqualTo(cursor);
    }

    @Test
    void missingCursorStartsFromTheBeginningAndGarbageIsRejected() {
        assertThat(TimelineCursor.parse(null)).isEqualTo(TimelineCursor.START);
        assertThatThrownBy(() -> TimelineCursor.parse("42"))
                .extracting("code").isEqualTo("INVALID_CURSOR");
        assertThatThrownBy(() -> TimelineCursor.parse("yesterday_1"))
                .extracting("code").isEqualTo("INVALID_CURSOR");
    }
}
