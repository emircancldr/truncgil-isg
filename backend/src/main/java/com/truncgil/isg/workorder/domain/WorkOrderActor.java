package com.truncgil.isg.workorder.domain;

/**
 * The parts a user can play for one work order. The same person may play several, for example a
 * unit manager who assigned the work to themselves.
 */
public enum WorkOrderActor {
    /** Holds {@code workorder.verify}: opens, reroutes, verifies, sends back and cancels. */
    OHS_SPECIALIST,
    /** Manager of the work order's unit: assigns, returns, holds and resumes. */
    UNIT_MANAGER,
    /** The staff member the work is assigned to: starts, holds, resumes and resolves. */
    ASSIGNEE
}
