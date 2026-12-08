package com.truncgil.isg.report;

import com.truncgil.isg.shared.application.CurrentUser;
import java.util.UUID;

/** Report access checks for modules that show things attached to a report. */
public interface ReportVisibility {

    /**
     * Passes when the user may see the report. Otherwise answers 404 as if it did not exist; an
     * existing report outside the user's scope is also written to the audit log.
     *
     * @throws com.truncgil.isg.shared.domain.NotFoundException when the user may not see it
     */
    void requireVisible(UUID reportId, CurrentUser user);
}
