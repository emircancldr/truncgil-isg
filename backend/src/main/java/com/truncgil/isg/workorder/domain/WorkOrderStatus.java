package com.truncgil.isg.workorder.domain;

import java.util.EnumSet;
import java.util.Set;

/** Lifecycle of a work order (implementation plan, section 5.3). */
public enum WorkOrderStatus {
    OPEN,
    ASSIGNED,
    IN_PROGRESS,
    ON_HOLD,
    RESOLVED,
    CLOSED,
    RETURNED,
    CANCELLED;

    /** Closed and cancelled work orders take no more commands. */
    public static final Set<WorkOrderStatus> FINISHED = EnumSet.of(CLOSED, CANCELLED);

    public boolean isFinished() {
        return FINISHED.contains(this);
    }
}
