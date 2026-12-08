package com.truncgil.isg.workorder.application;

import com.truncgil.isg.shared.domain.Priority;
import com.truncgil.isg.workorder.domain.WorkOrderStatus;
import java.util.UUID;

/**
 * Filters of the work order list; null fields do not filter.
 *
 * @param overdue true lists only late work orders
 */
public record WorkOrderFilter(WorkOrderStatus status, UUID unitId, Priority priority,
        UUID assigneeId, boolean overdue) {
}
