package com.truncgil.isg.workorder;

import java.util.UUID;

/** The repair is finished and waits for verification by OHS. */
public record WorkOrderResolved(UUID workOrderId, String woNo, UUID assigneeId) {
}
