package com.truncgil.isg.workorder;

import java.util.UUID;

/** The work was assigned or handed to another staff member. */
public record WorkOrderAssigned(UUID workOrderId, String woNo, UUID unitId, UUID assigneeId,
        UUID assignedBy) {
}
