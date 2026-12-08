package com.truncgil.isg.workorder;

import java.time.Instant;
import java.util.List;

/** Open work orders near or past their due dates, for the SLA job. */
public interface WorkOrderDeadlines {

    /**
     * Work orders that are not closed or cancelled and either not started with a response due
     * date before {@code responseHorizon}, or not resolved with a resolution due date before
     * {@code now}. Uses the partial due date indexes.
     */
    List<Deadline> candidates(Instant responseHorizon, Instant now);
}
