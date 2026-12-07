package com.truncgil.isg.sla;

import com.truncgil.isg.shared.domain.Priority;
import java.time.Instant;

/** Due date calculation offered to the work order module. */
public interface SlaPolicies {

    /**
     * Due dates of a work order opened at the given time with the given priority.
     *
     * @throws com.truncgil.isg.shared.domain.BusinessRuleException with code
     *     {@code NO_SLA_POLICY} when no active policy exists for the priority
     */
    DueDates dueDates(Priority priority, Instant openedAt);
}
