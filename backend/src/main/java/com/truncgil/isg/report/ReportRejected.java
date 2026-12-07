package com.truncgil.isg.report;

import java.util.UUID;

/** An OHS specialist rejected a report; the reporter is told the reason (later days). */
public record ReportRejected(UUID reportId, String reportNo, UUID reporterId, String reason) {
}
