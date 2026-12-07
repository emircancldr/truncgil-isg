package com.truncgil.isg.workorder;

import java.util.UUID;

/** The unit gave the work back to OHS because it is not theirs. */
public record WorkOrderReturned(UUID workOrderId, String woNo, UUID unitId, String reason,
        UUID returnedBy) {
}
