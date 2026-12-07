package com.truncgil.isg.workorder;

import java.time.Instant;
import java.util.UUID;

/** A work order was opened; SLA tracking starts and the unit manager is told (later days). */
public record WorkOrderCreated(UUID workOrderId, String woNo, UUID unitId, String priority,
        UUID reportId, Instant responseDueAt, Instant resolutionDueAt) {
}
