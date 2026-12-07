package com.truncgil.isg.workorder.domain;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Persistence port for {@link WorkOrderReport}. Implemented in the infrastructure layer. */
public interface WorkOrderReportRepository {

    <S extends WorkOrderReport> S save(S entity);

    /** Links that are still in force, oldest first. */
    List<WorkOrderReport> findByIdWorkOrderIdAndUnlinkedAtIsNullOrderByLinkedAtAsc(
            UUID workOrderId);

    Optional<WorkOrderReport> findByIdReportIdAndUnlinkedAtIsNull(UUID reportId);
}
