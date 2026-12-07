package com.truncgil.isg.workorder;

import java.util.UUID;

/**
 * Work order operations offered to the report module for triage. Both run inside the caller's
 * transaction, so the report and the work order change together or not at all.
 */
public interface WorkOrders {

    /** Opens a work order for the report; the caller must be an OHS specialist. */
    WorkOrderRef openFromReport(NewWorkOrder command);

    /**
     * Links a report as a duplicate of an open work order.
     *
     * @throws com.truncgil.isg.shared.domain.BusinessRuleException with code
     *     {@code WORK_ORDER_NOT_OPEN} when the work order is closed or cancelled
     */
    WorkOrderRef linkDuplicate(UUID workOrderId, UUID reportId);
}
