package com.truncgil.isg.workorder.domain;

import java.util.Optional;
import java.util.UUID;

/** Persistence port for {@link WorkOrder}. Implemented in the infrastructure layer. */
public interface WorkOrderRepository {

    <S extends WorkOrder> S saveAndFlush(S entity);

    Optional<WorkOrder> findById(UUID id);
}
