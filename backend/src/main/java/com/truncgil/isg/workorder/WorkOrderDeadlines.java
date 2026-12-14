package com.truncgil.isg.workorder;

import java.time.Instant;
import java.util.List;

/** Open work orders near or past their due dates, for the SLA job. */
public interface WorkOrderDeadlines {

    /**
     * Work orders that are not closed or cancelled and either not started yet, or not resolved
     * with a resolution due date before {@code now}.
     */
    List<Deadline> candidates(Instant now);
}
