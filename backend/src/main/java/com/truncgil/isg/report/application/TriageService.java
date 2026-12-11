package com.truncgil.isg.report.application;

import com.truncgil.isg.media.Attachments;
import com.truncgil.isg.report.ReportActivity;
import com.truncgil.isg.report.ReportRejected;
import com.truncgil.isg.report.application.ReportViews.ReportDetail;
import com.truncgil.isg.report.application.TriageCommands.Convert;
import com.truncgil.isg.report.application.TriageCommands.Link;
import com.truncgil.isg.report.application.TriageCommands.Reject;
import com.truncgil.isg.report.domain.HazardReport;
import com.truncgil.isg.report.domain.HazardReportRepository;
import com.truncgil.isg.report.domain.ReportStatus;
import com.truncgil.isg.shared.application.CurrentUserProvider;
import com.truncgil.isg.shared.domain.NotFoundException;
import com.truncgil.isg.workorder.NewWorkOrder;
import com.truncgil.isg.workorder.WorkOrderRef;
import com.truncgil.isg.workorder.WorkOrders;
import java.time.Clock;
import java.util.Map;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Triage by OHS specialists: open a report for review, then reject it, link it to an open work
 * order as a duplicate or convert it into a new work order. The report and the work order
 * change in one transaction. Every command needs the report's version (ETag).
 */
@Service
@Transactional
public class TriageService {

    private final HazardReportRepository reports;
    private final WorkOrders workOrders;
    private final Attachments attachments;
    private final ReportQueries queries;
    private final CurrentUserProvider currentUser;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    TriageService(HazardReportRepository reports, WorkOrders workOrders, Attachments attachments,
            ReportQueries queries, CurrentUserProvider currentUser,
            ApplicationEventPublisher events, Clock clock) {
        this.reports = reports;
        this.workOrders = workOrders;
        this.attachments = attachments;
        this.queries = queries;
        this.currentUser = currentUser;
        this.events = events;
        this.clock = clock;
    }

    /** The outcome of a triage command; {@code workOrder} is null for review and reject. */
    public record TriageResult(ReportDetail report, WorkOrderRef workOrder) {
    }

    public TriageResult review(UUID id, int version) {
        HazardReport report = load(id, version);
        ReportStatus from = report.getStatus();
        report.review(currentUser.require().id(), clock.instant());
        if (from != report.getStatus()) {
            activity(report, "REVIEW", from, Map.of());
        }
        return result(report, null);
    }

    public TriageResult reject(UUID id, int version, Reject command) {
        HazardReport report = load(id, version);
        ReportStatus from = report.getStatus();
        report.reject(command.reason());
        events.publishEvent(new ReportRejected(report.getId(), report.getReportNo(),
                report.getReporterId(), report.getRejectionReason()));
        activity(report, "REJECT", from, Map.of("reason", report.getRejectionReason()));
        return result(report, null);
    }

    public TriageResult link(UUID id, int version, Link command) {
        HazardReport report = load(id, version);
        ReportStatus from = report.getStatus();
        report.markDuplicate();
        WorkOrderRef workOrder = workOrders.linkDuplicate(command.workOrderId(), report.getId());
        activity(report, "LINK", from, Map.of("workOrderId", workOrder.id().toString(),
                "woNo", workOrder.woNo()));
        return result(report, workOrder);
    }

    public TriageResult convert(UUID id, int version, Convert c) {
        HazardReport report = load(id, version);
        ReportStatus from = report.getStatus();
        report.markConverted();
        WorkOrderRef opened = workOrders.openFromReport(new NewWorkOrder(report.getId(),
                c.title(), orDefault(c.description(), report.getDescription()), c.unitId(),
                c.priority(), c.interimMeasure(),
                orDefault(c.categoryId(), report.getCategoryId()),
                orDefault(c.locationId(), report.getLocationId()),
                orDefault(c.equipmentId(), report.getEquipmentId())));
        activity(report, "CONVERT", from, Map.of("workOrderId", opened.id().toString(),
                "woNo", opened.woNo()));
        return result(report, opened);
    }

    private void activity(HazardReport report, String action, ReportStatus from,
            Map<String, String> details) {
        events.publishEvent(new ReportActivity(report.getId(), report.getReportNo(), action,
                from.name(), report.getStatus().name(), currentUser.require().id(), details,
                clock.instant()));
    }

    private HazardReport load(UUID id, int version) {
        HazardReport report = reports.findById(id)
                .orElseThrow(() -> new NotFoundException("Report", id));
        report.checkVersion(version);
        return report;
    }

    private TriageResult result(HazardReport report, WorkOrderRef workOrder) {
        HazardReport saved = reports.saveAndFlush(report);
        return new TriageResult(ReportDetail.of(saved, attachments.forReport(saved.getId()),
                queries.context(saved.getId())), workOrder);
    }

    private static <T> T orDefault(T value, T fallback) {
        return value == null ? fallback : value;
    }
}
