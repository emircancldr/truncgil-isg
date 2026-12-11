package com.truncgil.isg.workorder.application;

import com.truncgil.isg.shared.domain.Priority;
import com.truncgil.isg.workorder.domain.WorkOrderStatus;
import java.util.Set;
import java.util.UUID;

/**
 * Filters of the work order list; null fields do not filter.
 *
 * @param statuses work orders in any of these states; empty does not filter
 * @param overdue true lists only late work orders
 * @param q text in the work order number or title, case ignored
 */
public record WorkOrderFilter(Set<WorkOrderStatus> statuses, UUID unitId, Priority priority,
        UUID assigneeId, boolean overdue, String q) {

    public WorkOrderFilter {
        statuses = statuses == null ? Set.of() : Set.copyOf(statuses);
    }
}
