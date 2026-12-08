package com.truncgil.isg.report;

import com.truncgil.isg.shared.application.CurrentUser;
import java.util.UUID;

/** Whether a user may see a report, for modules that show things attached to it. */
public interface ReportVisibility {

    boolean isVisible(UUID reportId, CurrentUser user);
}
