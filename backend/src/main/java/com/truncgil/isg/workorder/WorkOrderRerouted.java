package com.truncgil.isg.workorder;

import java.util.UUID;

/** OHS sent the work order to another unit; the managers of the new unit are told. */
public record WorkOrderRerouted(UUID workOrderId, String woNo, UUID fromUnitId, UUID toUnitId,
        UUID reroutedBy) {
}
