package com.truncgil.isg.workorder;

import java.util.UUID;

/**
 * OHS did not accept the repair and sent the work back; the assignee and the unit managers are
 * told the reason.
 */
public record WorkOrderReopened(UUID workOrderId, String woNo, UUID unitId, UUID assigneeId,
        String reason, UUID reopenedBy) {
}
