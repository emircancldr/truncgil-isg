package com.truncgil.isg.workorder.domain;

import jakarta.persistence.Embeddable;
import java.io.Serializable;
import java.util.UUID;

/** Primary key of {@link WorkOrderReport}. */
@Embeddable
public record WorkOrderReportId(UUID workOrderId, UUID reportId) implements Serializable {
}
