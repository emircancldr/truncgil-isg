package com.truncgil.isg.analytics.domain;

import com.truncgil.isg.shared.domain.BusinessRuleException;
import java.time.Duration;
import java.time.Instant;

/**
 * A reporting period, {@code from} inclusive and {@code to} exclusive. Without values it is the
 * last 30 days; it may span at most 366 days so trend series and map layers stay small.
 */
public record Period(Instant from, Instant to) {

    public static final Duration DEFAULT_LENGTH = Duration.ofDays(30);
    public static final Duration MAX_LENGTH = Duration.ofDays(366);
    static final String INVALID = "INVALID_PERIOD";

    public Period {
        if (!from.isBefore(to)) {
            throw new BusinessRuleException(INVALID, "The period must start before it ends.");
        }
        if (Duration.between(from, to).compareTo(MAX_LENGTH) > 0) {
            throw new BusinessRuleException(INVALID, "The period may span at most 366 days.");
        }
    }

    /** Fills missing ends: {@code to} defaults to now, {@code from} to 30 days before it. */
    public static Period of(Instant from, Instant to, Instant now) {
        Instant end = to == null ? now : to;
        return new Period(from == null ? end.minus(DEFAULT_LENGTH) : from, end);
    }
}
