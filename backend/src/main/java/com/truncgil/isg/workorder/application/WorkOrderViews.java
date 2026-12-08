package com.truncgil.isg.workorder.application;

import com.truncgil.isg.media.AttachmentInfo;
import com.truncgil.isg.shared.domain.Priority;
import com.truncgil.isg.workorder.domain.HoldReason;
import com.truncgil.isg.workorder.domain.ReportLinkType;
import com.truncgil.isg.workorder.domain.WorkOrder;
import com.truncgil.isg.workorder.domain.WorkOrderReport;
import com.truncgil.isg.workorder.domain.WorkOrderStatus;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** Response bodies of work orders. */
public final class WorkOrderViews {

    private WorkOrderViews() {
    }

    public record WorkOrderSummary(UUID id, String woNo, String title, WorkOrderStatus status,
            Priority priority, UUID unitId, UUID assigneeId, Instant responseDueAt,
            Instant resolutionDueAt, boolean overdue, Instant createdAt) {

        static WorkOrderSummary of(WorkOrder w, Instant now) {
            return new WorkOrderSummary(w.getId(), w.getWoNo(), w.getTitle(), w.getStatus(),
                    w.getPriority(), w.getUnitId(), w.getAssigneeId(), w.getResponseDueAt(),
                    w.getResolutionDueAt(), w.isOverdue(now), w.getCreatedAt());
        }
    }

    /** A work order with its reports, assignment and hold history and repair evidence. */
    public record WorkOrderDetail(UUID id, String woNo, String title, String description,
            WorkOrderStatus status, Priority priority, UUID unitId, UUID assigneeId,
            UUID categoryId, UUID locationId, UUID equipmentId, Instant responseDueAt,
            Instant resolutionDueAt, boolean overdue, String interimMeasure, String resolutionNote,
            UUID createdBy, Instant createdAt, Instant startedAt, Instant resolvedAt,
            Instant closedAt, UUID closedBy, int reopenCount, List<ReportLink> reports,
            List<Assignment> assignments, List<Hold> holds, List<AttachmentInfo> evidence,
            Integer version) {

        static WorkOrderDetail of(WorkOrder w, List<WorkOrderReport> links,
                List<AttachmentInfo> evidence, Instant now) {
            return new WorkOrderDetail(w.getId(), w.getWoNo(), w.getTitle(), w.getDescription(),
                    w.getStatus(), w.getPriority(), w.getUnitId(), w.getAssigneeId(),
                    w.getCategoryId(), w.getLocationId(), w.getEquipmentId(),
                    w.getResponseDueAt(), w.getResolutionDueAt(), w.isOverdue(now),
                    w.getInterimMeasure(),
                    w.getResolutionNote(), w.getCreatedBy(), w.getCreatedAt(), w.getStartedAt(),
                    w.getResolvedAt(), w.getClosedAt(), w.getClosedBy(), w.getReopenCount(),
                    links.stream().map(l -> new ReportLink(l.getReportId(), l.getLinkType(),
                            l.getLinkedAt())).toList(),
                    w.getAssignments().stream().map(a -> new Assignment(a.getAssigneeId(),
                            a.getUnitId(), a.getAssignedBy(), a.getAssignedAt(), a.getEndedAt(),
                            a.getEndReason())).toList(),
                    w.getHolds().stream().map(h -> new Hold(h.getReason(), h.getNote(),
                            h.getStartedAt(), h.getEndedAt())).toList(),
                    evidence, w.getVersion());
        }
    }

    public record ReportLink(UUID reportId, ReportLinkType linkType, Instant linkedAt) {
    }

    public record Assignment(UUID assigneeId, UUID unitId, UUID assignedBy, Instant assignedAt,
            Instant endedAt, String endReason) {
    }

    public record Hold(HoldReason reason, String note, Instant startedAt, Instant endedAt) {
    }
}
