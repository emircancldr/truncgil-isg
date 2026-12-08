package com.truncgil.isg.sla.application;

import java.time.Instant;
import java.util.UUID;

/** The record of crossed thresholds. Implemented with SQL in the infrastructure layer. */
public interface SlaEventLog {

    /**
     * Records the threshold unless it is already recorded for the work order.
     *
     * @return true when this call recorded it
     */
    boolean recordOnce(UUID workOrderId, String threshold, int level, Instant dueAt,
            Instant occurredAt);
}
