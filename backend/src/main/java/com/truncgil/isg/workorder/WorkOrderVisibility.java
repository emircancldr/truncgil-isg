package com.truncgil.isg.workorder;

import com.truncgil.isg.shared.application.CurrentUser;
import java.util.UUID;

/** Whether a user may see a work order, for modules that show things attached to it. */
public interface WorkOrderVisibility {

    boolean isVisible(UUID workOrderId, CurrentUser user);
}
