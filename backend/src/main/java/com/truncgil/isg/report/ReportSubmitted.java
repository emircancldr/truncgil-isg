package com.truncgil.isg.report;

import java.time.Instant;
import java.util.UUID;

/**
 * A new hazard report was saved. The notification module tells the OHS specialists and the
 * AI module analyses it (phase 4); listeners arrive on later days.
 */
public record ReportSubmitted(UUID reportId, String reportNo, String type, UUID siteId,
        UUID locationId, UUID categoryId, UUID reporterId, Instant submittedAt) {
}
