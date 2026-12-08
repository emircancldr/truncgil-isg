package com.truncgil.isg.report.application;

import com.truncgil.isg.report.ReportActivity;
import com.truncgil.isg.report.ReportClosed;
import com.truncgil.isg.report.domain.HazardReport;
import com.truncgil.isg.report.domain.HazardReportRepository;
import com.truncgil.isg.workorder.WorkOrderCancelled;
import com.truncgil.isg.workorder.WorkOrderClosed;
import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Consumer;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.stereotype.Component;

/**
 * Follows the work orders behind reports: a closed work order closes its reports (and their
 * reporters are told through {@link ReportClosed}), a cancelled one sends them back to review.
 * Runs after the work order change commits; a failed run is retried from the event registry.
 */
@Component
class WorkOrderOutcomes {

    private final HazardReportRepository reports;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    WorkOrderOutcomes(HazardReportRepository reports, ApplicationEventPublisher events,
            Clock clock) {
        this.reports = reports;
        this.events = events;
        this.clock = clock;
    }

    @ApplicationModuleListener
    void on(WorkOrderClosed event) {
        apply(event.reportIds(), HazardReport::close, "CLOSE", event.closedBy(),
                Map.of("workOrderId", event.workOrderId().toString(), "woNo", event.woNo()),
                report -> events.publishEvent(new ReportClosed(report.getId(),
                        report.getReportNo(), report.getReporterId(), event.workOrderId(),
                        event.woNo())));
    }

    @ApplicationModuleListener
    void on(WorkOrderCancelled event) {
        apply(event.reportIds(), HazardReport::returnToReview, "RETURN_TO_REVIEW",
                event.cancelledBy(), Map.of("workOrderId", event.workOrderId().toString(),
                        "woNo", event.woNo(), "reason", event.reason()), report -> { });
    }

    private void apply(List<UUID> reportIds, Consumer<HazardReport> change, String action,
            UUID actorId, Map<String, String> details, Consumer<HazardReport> changed) {
        for (UUID id : reportIds) {
            reports.findById(id).ifPresent(report -> {
                String from = report.getStatus().name();
                change.accept(report);
                reports.saveAndFlush(report);
                if (!from.equals(report.getStatus().name())) {
                    changed.accept(report);
                }
                events.publishEvent(new ReportActivity(report.getId(), report.getReportNo(),
                        action, from, report.getStatus().name(), actorId, details,
                        clock.instant()));
            });
        }
    }
}
