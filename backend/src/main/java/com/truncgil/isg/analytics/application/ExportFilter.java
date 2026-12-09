package com.truncgil.isg.analytics.application;

import java.time.Instant;

/**
 * Filters of the work order export, the same as the work order list plus an opening period;
 * null fields do not filter.
 *
 * @param from opened at or after this moment
 * @param to opened before this moment
 */
public record ExportFilter(String status, String priority, boolean overdue, Instant from,
        Instant to) {
}
