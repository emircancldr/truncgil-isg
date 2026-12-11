package com.truncgil.isg.report.application;

import com.truncgil.isg.report.domain.ReportStatus;
import com.truncgil.isg.report.domain.ReportType;
import java.time.Instant;
import java.util.Set;
import java.util.UUID;

/**
 * Filters of the report list; null fields do not filter.
 *
 * @param statuses reports in any of these states; empty does not filter
 * @param locationId reports in this location or any location below it
 * @param q full text search in the description with Turkish word stems
 * @param reporterId only reports of this user (used by "my reports")
 */
public record ReportFilter(Set<ReportStatus> statuses, ReportType type, UUID siteId,
        UUID locationId, UUID categoryId, Instant from, Instant to, String q, UUID reporterId) {

    public ReportFilter {
        statuses = statuses == null ? Set.of() : Set.copyOf(statuses);
    }

    static ReportFilter ofReporter(UUID reporterId) {
        return new ReportFilter(Set.of(), null, null, null, null, null, null, null, reporterId);
    }
}
