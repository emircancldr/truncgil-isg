package com.truncgil.isg.workorder;

import java.util.List;
import java.util.UUID;

/** OHS cancelled the work order. The reports it was linked to go back to review. */
public record WorkOrderCancelled(UUID workOrderId, String woNo, List<UUID> reportIds,
        String reason, UUID cancelledBy) {
}
