package com.truncgil.isg.sla.domain;

import com.truncgil.isg.shared.domain.Priority;
import java.util.Optional;

/** Persistence port for {@link SlaPolicy}. Implemented in the infrastructure layer. */
public interface SlaPolicyRepository {

    Optional<SlaPolicy> findByPriorityAndActiveTrue(Priority priority);
}
