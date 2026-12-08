package com.truncgil.isg.report;

import java.util.UUID;

/** The work order behind a report was verified and the report closed; the reporter is told. */
public record ReportClosed(UUID reportId, String reportNo, UUID reporterId, UUID workOrderId,
        String woNo) {
}
