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

    /**
     * One report with signed URLs of its photos and video.
     *
     * @param context names of what the report points to and the work order it went to; all
     *     empty in the answer to a submit, which the reporter has just filled in
     */
    public record ReportDetail(UUID id, String reportNo, ReportType type, ReportStatus status,
            String description, UUID siteId, UUID locationId, UUID equipmentId,
            UUID categoryId, GeoJson.Point position, String locationNote, UUID reporterId,
            ReportSource source, Instant createdAt, Instant reviewedAt, String rejectionReason,
            List<AttachmentInfo> attachments, ReportClosure closure, ReportContext context,
            Integer version) {

        static ReportDetail of(HazardReport r, List<AttachmentInfo> attachments,
                ReportContext context) {
            return of(r, attachments, null, context);
        }

        static ReportDetail of(HazardReport r, List<AttachmentInfo> attachments,
                ReportClosure closure, ReportContext context) {
            return new ReportDetail(r.getId(), r.getReportNo(), r.getType(), r.getStatus(),
                    r.getDescription(), r.getSiteId(), r.getLocationId(), r.getEquipmentId(),
                    r.getCategoryId(), GeoJson.Point.of(r.getPosition()), r.getLocationNote(),
                    r.getReporterId(), r.getSource(), r.getCreatedAt(), r.getReviewedAt(),
                    r.getRejectionReason(), attachments, closure, context, r.getVersion());
        }

        /**
         * The report without who sent it, for the unit repairing the hazard: the repair does
         * not need the reporter (KVKK, only the personal data the process needs).
         */
        ReportDetail withoutReporter() {
            ReportContext names = context == null ? null : new ReportContext(null,
                    context.siteName(), context.locationName(), context.equipmentName(),
                    context.categoryName(), context.workOrder());
            return new ReportDetail(id, reportNo, type, status, description, siteId, locationId,
                    equipmentId, categoryId, position, locationNote, null, source, createdAt,
                    reviewedAt, rejectionReason, attachments, closure, names, version);
        }
    }

    /**
     * Display names of the records a report points to, null where it has none, and the work
     * order it is linked to now (empty until converted or linked, and again after a cancel).
     */
    public record ReportContext(String reporterName, String siteName, String locationName,
            String equipmentName, String categoryName, LinkedWorkOrder workOrder) {

        public static final ReportContext NONE =
                new ReportContext(null, null, null, null, null, null);
    }

    /** @param linkType ORIGIN for the report it was opened from, DUPLICATE for linked ones */
    public record LinkedWorkOrder(UUID id, String woNo, String status, String linkType) {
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
