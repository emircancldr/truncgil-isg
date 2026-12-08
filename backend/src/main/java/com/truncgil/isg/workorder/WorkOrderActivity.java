package com.truncgil.isg.workorder;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

/**
 * Something happened to a work order: one of the state commands, or a due date change. Published
 * for every change so the timeline can show who did what and why.
 *
 * @param action the command, for example ASSIGN, HOLD or CHANGE_DUE_DATES
 * @param details command specific values such as the reason, the assignee or the hold reason
 */
public record WorkOrderActivity(UUID workOrderId, String woNo, String action, String fromStatus,
        String toStatus, UUID actorId, Map<String, String> details, Instant occurredAt) {
}
