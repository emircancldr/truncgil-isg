package com.truncgil.isg.analytics.application;

import java.time.Instant;

/** One work order as a spreadsheet row. */
public record ExportRow(String woNo, String reportNo, String title, String status,
        String priority, String unit, String assignee, String category, String location,
        String equipment, Instant createdAt, Instant responseDueAt, Instant resolutionDueAt,
        Instant startedAt, Instant resolvedAt, Instant closedAt, boolean overdue) {
}
