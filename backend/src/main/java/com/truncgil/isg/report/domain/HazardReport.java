package com.truncgil.isg.report.domain;

import com.truncgil.isg.shared.domain.BaseEntity;
import com.truncgil.isg.shared.domain.BusinessRuleException;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import org.locationtech.jts.geom.Point;

/**
 * A hazard reported by an employee: what, where (map point and the area found from it) and who.
 * {@code clientRequestId} is the client's Idempotency-Key, so a resent report is not saved twice.
 */
@Entity
@Table(name = "hazard_report")
public class HazardReport extends BaseEntity {

    @Column(nullable = false, updatable = false, length = 20)
    private String reportNo;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private ReportType type;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ReportStatus status;

    @Column(nullable = false)
    private String description;

    private UUID categoryId;

    private UUID equipmentId;

    @Column(nullable = false)
    private UUID siteId;

    private UUID locationId;

    @Column(nullable = false)
    private Point position;

    @Column(length = 200)
    private String locationNote;

    @Column(nullable = false, updatable = false)
    private UUID reporterId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private ReportSource source;

    @Column(nullable = false, updatable = false)
    private UUID clientRequestId;

    private UUID reviewedBy;

    private Instant reviewedAt;

    private String rejectionReason;

    protected HazardReport() {
    }

    private HazardReport(Submission submission) {
        this.reportNo = submission.reportNo();
        this.type = submission.type();
        this.status = ReportStatus.SUBMITTED;
        this.description = submission.description();
        this.categoryId = submission.categoryId();
        this.equipmentId = submission.equipmentId();
        this.siteId = submission.siteId();
        this.locationId = submission.locationId();
        this.position = submission.position();
        this.locationNote = submission.locationNote();
        this.reporterId = submission.reporterId();
        this.source = submission.source();
        this.clientRequestId = submission.clientRequestId();
    }

    public static HazardReport submit(Submission submission) {
        return new HazardReport(submission);
    }

    /** Everything a new report is made of, after the place was resolved. */
    public record Submission(String reportNo, ReportType type, String description,
            UUID categoryId, UUID equipmentId, UUID siteId, UUID locationId, Point position,
            String locationNote, UUID reporterId, ReportSource source, UUID clientRequestId) {
    }

    /** An OHS specialist opens the report; opening it again changes nothing. */
    public void review(UUID by, Instant at) {
        if (status != ReportStatus.UNDER_REVIEW) {
            moveTo(ReportStatus.UNDER_REVIEW);
            this.reviewedBy = by;
            this.reviewedAt = at;
        }
    }

    /** Rejects an invalid report; the reason is shown to the reporter. */
    public void reject(String reason) {
        if (reason == null || reason.isBlank()) {
            throw new BusinessRuleException("REASON_REQUIRED", "Give the reason for rejecting.");
        }
        moveTo(ReportStatus.REJECTED);
        this.rejectionReason = reason.strip();
    }

    public void markConverted() {
        moveTo(ReportStatus.CONVERTED);
    }

    public void markDuplicate() {
        moveTo(ReportStatus.DUPLICATE);
    }

    /** The work order behind the report was verified and closed. */
    public void close() {
        moveTo(ReportStatus.CLOSED);
    }

    /** The work order behind the report was cancelled; it needs triage again. */
    public void returnToReview() {
        moveTo(ReportStatus.UNDER_REVIEW);
    }

    private void moveTo(ReportStatus next) {
        ReportTransitions.check(status, next);
        this.status = next;
    }

    public String getReportNo() {
        return reportNo;
    }

    public ReportType getType() {
        return type;
    }

    public ReportStatus getStatus() {
        return status;
    }

    public String getDescription() {
        return description;
    }

    public UUID getCategoryId() {
        return categoryId;
    }

    public UUID getEquipmentId() {
        return equipmentId;
    }

    public UUID getSiteId() {
        return siteId;
    }

    public UUID getLocationId() {
        return locationId;
    }

    public Point getPosition() {
        return position;
    }

    public String getLocationNote() {
        return locationNote;
    }

    public UUID getReporterId() {
        return reporterId;
    }

    public ReportSource getSource() {
        return source;
    }

    public UUID getClientRequestId() {
        return clientRequestId;
    }

    public UUID getReviewedBy() {
        return reviewedBy;
    }

    public Instant getReviewedAt() {
        return reviewedAt;
    }

    public String getRejectionReason() {
        return rejectionReason;
    }
}
