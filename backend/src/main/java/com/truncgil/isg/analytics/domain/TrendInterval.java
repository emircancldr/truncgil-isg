package com.truncgil.isg.analytics.domain;

/** Width of one point of a trend series; the names are PostgreSQL {@code date_trunc} fields. */
public enum TrendInterval {
    DAY("day", "1 day"),
    WEEK("week", "1 week"),
    MONTH("month", "1 month");

    private final String field;
    private final String step;

    TrendInterval(String field, String step) {
        this.field = field;
        this.step = step;
    }

    /** {@code date_trunc} field, for example {@code week}. */
    public String field() {
        return field;
    }

    /** SQL interval between two points, for example {@code 1 week}. */
    public String step() {
        return step;
    }
}
