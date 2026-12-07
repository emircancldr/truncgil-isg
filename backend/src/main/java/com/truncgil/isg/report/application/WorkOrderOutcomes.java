package com.truncgil.isg.report.application;

import com.truncgil.isg.report.domain.HazardReport;
import com.truncgil.isg.report.domain.HazardReportRepository;
import com.truncgil.isg.workorder.WorkOrderCancelled;
import com.truncgil.isg.workorder.WorkOrderClosed;
import java.util.List;
import java.util.UUID;
import java.util.function.Consumer;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.stereotype.Component;

/**
 * Follows the work orders behind reports: a closed work order closes its reports, a cancelled
 * one sends them back to review. Runs after the work order change commits; a failed run is
 * retried from the event registry.
 */
@Component
class WorkOrderOutcomes {

    private final HazardReportRepository reports;

    WorkOrderOutcomes(HazardReportRepository reports) {
        this.reports = reports;
    }

    @ApplicationModuleListener
    void on(WorkOrderClosed event) {
        apply(event.reportIds(), HazardReport::close);
    }

    @ApplicationModuleListener
    void on(WorkOrderCancelled event) {
        apply(event.reportIds(), HazardReport::returnToReview);
    }

    private void apply(List<UUID> reportIds, Consumer<HazardReport> change) {
        for (UUID id : reportIds) {
            reports.findById(id).ifPresent(report -> {
                change.accept(report);
                reports.saveAndFlush(report);
            });
        }
    }
}
