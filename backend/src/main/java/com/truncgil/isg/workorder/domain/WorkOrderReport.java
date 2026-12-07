package com.truncgil.isg.workorder.domain;

import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

/**
 * A report behind a work order. A report has at most one active link; cancelling the work order
 * ends its links so the reports can be triaged again.
 */
@Entity
@Table(name = "work_order_report")
public class WorkOrderReport {

    @EmbeddedId
    private WorkOrderReportId id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false, length = 10)
    private ReportLinkType linkType;

    @Column(updatable = false)
    private UUID linkedBy;

    @Column(nullable = false, updatable = false)
    private Instant linkedAt;

    private Instant unlinkedAt;

    protected WorkOrderReport() {
    }

    public WorkOrderReport(UUID workOrderId, UUID reportId, ReportLinkType linkType,
            UUID linkedBy, Instant linkedAt) {
        this.id = new WorkOrderReportId(workOrderId, reportId);
        this.linkType = linkType;
        this.linkedBy = linkedBy;
        this.linkedAt = linkedAt;
    }

    public void unlink(Instant at) {
        this.unlinkedAt = at;
    }

    public UUID getReportId() {
        return id.reportId();
    }

    public UUID getWorkOrderId() {
        return id.workOrderId();
    }

    public ReportLinkType getLinkType() {
        return linkType;
    }

    public UUID getLinkedBy() {
        return linkedBy;
    }

    public Instant getLinkedAt() {
        return linkedAt;
    }

    public Instant getUnlinkedAt() {
        return unlinkedAt;
    }
}
