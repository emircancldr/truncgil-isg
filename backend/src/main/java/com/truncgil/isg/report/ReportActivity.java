package com.truncgil.isg.report;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

/**
 * Something happened to a report: submitted, reviewed, rejected, linked, converted, closed or
 * sent back to review. Published for every change so the timeline can show it.
 *
 * @param actorId who did it; null when it followed from a work order change
 */
public record ReportActivity(UUID reportId, String reportNo, String action, String fromStatus,
        String toStatus, UUID actorId, Map<String, String> details, Instant occurredAt) {
}
