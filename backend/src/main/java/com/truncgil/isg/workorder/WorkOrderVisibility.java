package com.truncgil.isg.workorder;

import com.truncgil.isg.shared.application.CurrentUser;
import java.util.UUID;

/** Work order access checks for modules that show things attached to a work order. */
public interface WorkOrderVisibility {

    /**
     * Passes when the user may see the work order. Otherwise answers 404 as if it did not exist;
     * an existing work order outside the user's scope is also written to the audit log.
     *
     * @throws com.truncgil.isg.shared.domain.NotFoundException when the user may not see it
     */
    void requireVisible(UUID workOrderId, CurrentUser user);

    /**
     * Whether the report is linked to a work order the user may see: the unit that repairs a
     * hazard needs the report's photos and place. Nothing is audited; a no is not an attempt.
     */
    boolean canSeeReport(UUID reportId, CurrentUser user);
}
