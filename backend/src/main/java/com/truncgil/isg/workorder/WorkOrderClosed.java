package com.truncgil.isg.workorder;

import java.util.List;
import java.util.UUID;

/** OHS verified the repair. The linked reports are closed and their reporters told. */
public record WorkOrderClosed(UUID workOrderId, String woNo, List<UUID> reportIds,
        UUID closedBy) {
}
