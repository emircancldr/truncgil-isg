package com.truncgil.isg.analytics.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.truncgil.isg.shared.domain.BusinessRuleException;
import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class PeriodTest {

    private static final Instant NOW = Instant.parse("2026-12-09T09:00:00Z");

    @Test
    void defaultsToTheLastThirtyDays() {
        Period period = Period.of(null, null, NOW);

        assertThat(period.to()).isEqualTo(NOW);
        assertThat(period.from()).isEqualTo(NOW.minus(Duration.ofDays(30)));
    }

    @Test
    void countsThirtyDaysBackFromAGivenEnd() {
        Instant end = NOW.minus(Duration.ofDays(5));

        assertThat(Period.of(null, end, NOW).from()).isEqualTo(end.minus(Duration.ofDays(30)));
    }

    @Test
    void acceptsExactlyTheLongestSpan() {
        assertThat(Period.of(NOW.minus(Period.MAX_LENGTH), NOW, NOW).from())
                .isEqualTo(NOW.minus(Duration.ofDays(366)));
    }

    @Test
    void rejectsLongerOrEmptyPeriods() {
        Instant tooEarly = NOW.minus(Period.MAX_LENGTH).minusSeconds(1);

        assertThatThrownBy(() -> Period.of(tooEarly, NOW, NOW))
                .isInstanceOfSatisfying(BusinessRuleException.class,
                        e -> assertThat(e.getCode()).isEqualTo("INVALID_PERIOD"));
        assertThatThrownBy(() -> Period.of(NOW, NOW, NOW))
                .isInstanceOf(BusinessRuleException.class);
        assertThatThrownBy(() -> Period.of(NOW.plusSeconds(1), NOW, NOW))
                .isInstanceOf(BusinessRuleException.class);
    }
}
