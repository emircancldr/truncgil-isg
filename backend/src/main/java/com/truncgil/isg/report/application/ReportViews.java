package com.truncgil.isg.report.application;

import com.truncgil.isg.media.AttachmentInfo;
import com.truncgil.isg.report.domain.HazardReport;
import com.truncgil.isg.report.domain.ReportSource;
import com.truncgil.isg.report.domain.ReportStatus;
import com.truncgil.isg.report.domain.ReportType;
import com.truncgil.isg.shared.domain.GeoJson;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** Response bodies of hazard reports. */
public final class ReportViews {

    private ReportViews() {
    }

    /** A row of a report list; {@code excerpt} holds the first 140 characters. */
    public record ReportSummary(UUID id, String reportNo, ReportType type, ReportStatus status,
            String excerpt, UUID siteId, UUID locationId, String locationName, UUID categoryId,
            UUID reporterId, String reporterName, ReportSource source, int attachmentCount,
            Instant createdAt) {
    }

    /** One report with signed URLs of its photos and video. */
    public record ReportDetail(UUID id, String reportNo, ReportType type, ReportStatus status,
            String description, UUID siteId, UUID locationId, UUID equipmentId,
            UUID categoryId, GeoJson.Point position, String locationNote, UUID reporterId,
            ReportSource source, Instant createdAt, Instant reviewedAt, String rejectionReason,
            List<AttachmentInfo> attachments, ReportClosure closure, Integer version) {

        static ReportDetail of(HazardReport r, List<AttachmentInfo> attachments) {
            return of(r, attachments, null);
        }

        static ReportDetail of(HazardReport r, List<AttachmentInfo> attachments,
                ReportClosure closure) {
            return new ReportDetail(r.getId(), r.getReportNo(), r.getType(), r.getStatus(),
                    r.getDescription(), r.getSiteId(), r.getLocationId(), r.getEquipmentId(),
                    r.getCategoryId(), GeoJson.Point.of(r.getPosition()), r.getLocationNote(),
                    r.getReporterId(), r.getSource(), r.getCreatedAt(), r.getReviewedAt(),
                    r.getRejectionReason(), attachments, closure, r.getVersion());
        }
    }

    /**
     * How a closed report was resolved: the work order, the repair note and the photos taken
     * after the repair. Null until the report is closed.
     */
    public record ReportClosure(String woNo, Instant resolvedAt, Instant closedAt,
            String resolutionNote, List<AttachmentInfo> photos) {
    }

    /** @param replayed true when the Idempotency-Key was seen before and nothing new was saved */
    public record SubmitResult(ReportDetail report, boolean replayed) {
    }
}
