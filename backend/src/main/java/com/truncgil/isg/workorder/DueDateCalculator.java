package com.truncgil.isg.workorder;

import com.truncgil.isg.shared.domain.Priority;
import java.time.Instant;

/**
 * Computes the due dates of a new work order. Declared here and implemented by the SLA module,
 * so the SLA module may depend on work orders (it follows their events) without a cycle.
 */
public interface DueDateCalculator {

    /**
     * Due dates of a work order opened at the given time with the given priority.
     *
     * @throws com.truncgil.isg.shared.domain.BusinessRuleException with code
     *     {@code NO_SLA_POLICY} when no active policy exists for the priority
     */
    DueDates dueDates(Priority priority, Instant openedAt);
}
