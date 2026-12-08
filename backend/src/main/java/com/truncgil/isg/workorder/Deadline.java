package com.truncgil.isg.workorder;

import java.time.Instant;
import java.util.UUID;

/** Timing of an open work order, as the SLA module needs it to find crossed thresholds. */
public record Deadline(UUID workOrderId, String woNo, UUID unitId, String priority,
        Instant openedAt, Instant startedAt, Instant resolvedAt, Instant responseDueAt,
        Instant resolutionDueAt) {
}
