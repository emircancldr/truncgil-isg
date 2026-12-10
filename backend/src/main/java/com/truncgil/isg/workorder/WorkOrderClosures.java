package com.truncgil.isg.workorder;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

/** How a report was resolved, for the report module to show its reporter. */
public interface WorkOrderClosures {

    /** The closed work order the report is linked to; empty until it is closed. */
    Optional<Closure> forReport(UUID reportId);

    record Closure(UUID workOrderId, String woNo, Instant resolvedAt, Instant closedAt,
            String resolutionNote) {
    }
}
