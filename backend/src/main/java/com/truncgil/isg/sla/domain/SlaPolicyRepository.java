package com.truncgil.isg.sla.domain;

import com.truncgil.isg.shared.domain.Priority;
import java.util.List;
import java.util.Optional;

/** Persistence port for {@link SlaPolicy}. Implemented in the infrastructure layer. */
public interface SlaPolicyRepository {

    Optional<SlaPolicy> findByPriorityAndActiveTrue(Priority priority);

    List<SlaPolicy> findAllByActiveTrueOrderByPriorityAsc();

    /** Longest response time of the active policies, in minutes; 0 when there is none. */
    int findLongestResponseMinutes();
}
