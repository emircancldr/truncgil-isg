package com.truncgil.isg.sla.domain;

import com.truncgil.isg.shared.domain.Priority;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Persistence port for {@link SlaPolicy}. Implemented in the infrastructure layer. */
public interface SlaPolicyRepository {

    Optional<SlaPolicy> findByPriorityAndActiveTrue(Priority priority);

    List<SlaPolicy> findAllByActiveTrueOrderByPriorityAsc();

    Optional<SlaPolicy> findById(UUID id);

    <S extends SlaPolicy> S saveAndFlush(S entity);
}
