package com.truncgil.isg.workorder.application;

import com.truncgil.isg.organization.UnitDirectory;
import com.truncgil.isg.organization.UnitRef;
import com.truncgil.isg.shared.application.CurrentUser;
import com.truncgil.isg.shared.application.CurrentUserProvider;
import com.truncgil.isg.shared.application.DocumentNumbers;
import com.truncgil.isg.shared.domain.BusinessRuleException;
import com.truncgil.isg.shared.domain.ConflictException;
import com.truncgil.isg.shared.domain.ForbiddenException;
import com.truncgil.isg.shared.domain.NotFoundException;
import com.truncgil.isg.workorder.DueDateCalculator;
import com.truncgil.isg.workorder.DueDates;
import com.truncgil.isg.workorder.NewWorkOrder;
import com.truncgil.isg.workorder.WorkOrderActivity;
import com.truncgil.isg.workorder.WorkOrderCreated;
import com.truncgil.isg.workorder.WorkOrderRef;
import com.truncgil.isg.workorder.WorkOrders;
import com.truncgil.isg.workorder.domain.ReportLinkType;
import com.truncgil.isg.workorder.domain.WorkOrder;
import com.truncgil.isg.workorder.domain.WorkOrderActor;
import com.truncgil.isg.workorder.domain.WorkOrderReport;
import com.truncgil.isg.workorder.domain.WorkOrderReportRepository;
import com.truncgil.isg.workorder.domain.WorkOrderRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Opens work orders from reports and links duplicates; used by report triage. */
@Service
@Transactional
class WorkOrderOpening implements WorkOrders {

    static final String NUMBER_PREFIX = "IE";

    private final WorkOrderRepository workOrders;
    private final WorkOrderReportRepository links;
    private final DueDateCalculator dueDates;
    private final UnitDirectory units;
    private final DocumentNumbers numbers;
    private final CurrentUserProvider currentUser;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    WorkOrderOpening(WorkOrderRepository workOrders, WorkOrderReportRepository links,
            DueDateCalculator dueDates, UnitDirectory units, DocumentNumbers numbers,
            CurrentUserProvider currentUser, ApplicationEventPublisher events, Clock clock) {
        this.workOrders = workOrders;
        this.links = links;
        this.dueDates = dueDates;
        this.units = units;
        this.numbers = numbers;
        this.currentUser = currentUser;
        this.events = events;
        this.clock = clock;
    }

    @Override
    public WorkOrderRef openFromReport(NewWorkOrder command) {
        CurrentUser user = currentUser.require();
        if (units.findById(command.unitId()).filter(UnitRef::active).isEmpty()) {
            throw new BusinessRuleException("INVALID_UNIT", "Choose an active unit.");
        }
        requireUnlinked(command.reportId());
        Instant now = clock.instant();
        DueDates due = dueDates.dueDates(command.priority(), now);
        WorkOrder workOrder = WorkOrder.open(new WorkOrder.Opening(numbers.next(NUMBER_PREFIX),
                command.title(), command.description(), command.priority(), command.unitId(),
                command.categoryId(), command.locationId(), command.equipmentId(),
                due.policyId(), due.responseDueAt(), due.resolutionDueAt(),
                command.interimMeasure()), WorkOrderAccess.openingActors(user));
        workOrders.saveAndFlush(workOrder);
        links.save(new WorkOrderReport(workOrder.getId(), command.reportId(),
                ReportLinkType.ORIGIN, user.id(), now));
        events.publishEvent(new WorkOrderCreated(workOrder.getId(), workOrder.getWoNo(),
                workOrder.getUnitId(), workOrder.getPriority().name(), command.reportId(),
                workOrder.getResponseDueAt(), workOrder.getResolutionDueAt()));
        events.publishEvent(new WorkOrderActivity(workOrder.getId(), workOrder.getWoNo(),
                "CREATE", null, workOrder.getStatus().name(), user.id(), Map.of(
                        "reportId", command.reportId().toString(),
                        "unitId", workOrder.getUnitId().toString(),
                        "priority", workOrder.getPriority().name(),
                        "responseDueAt", workOrder.getResponseDueAt().toString(),
                        "resolutionDueAt", workOrder.getResolutionDueAt().toString()), now));
        return ref(workOrder);
    }

    @Override
    public WorkOrderRef linkDuplicate(UUID workOrderId, UUID reportId) {
        CurrentUser user = currentUser.require();
        if (!WorkOrderAccess.openingActors(user).contains(WorkOrderActor.OHS_SPECIALIST)) {
            throw new ForbiddenException("Only OHS specialists link duplicate reports.");
        }
        WorkOrder workOrder = workOrders.findById(workOrderId)
                .orElseThrow(() -> new NotFoundException("Work order", workOrderId));
        if (workOrder.getStatus().isFinished()) {
            throw new BusinessRuleException("WORK_ORDER_NOT_OPEN",
                    "Duplicates can only be linked to a work order that is still open.");
        }
        requireUnlinked(reportId);
        Instant now = clock.instant();
        links.save(new WorkOrderReport(workOrderId, reportId, ReportLinkType.DUPLICATE,
                user.id(), now));
        events.publishEvent(new WorkOrderActivity(workOrderId, workOrder.getWoNo(),
                "LINK_DUPLICATE", workOrder.getStatus().name(), workOrder.getStatus().name(),
                user.id(), Map.of("reportId", reportId.toString()), now));
        return ref(workOrder);
    }

    private void requireUnlinked(UUID reportId) {
        if (links.findByIdReportIdAndUnlinkedAtIsNull(reportId).isPresent()) {
            throw new ConflictException("REPORT_ALREADY_LINKED",
                    "The report already belongs to a work order.");
        }
    }

    private static WorkOrderRef ref(WorkOrder workOrder) {
        return new WorkOrderRef(workOrder.getId(), workOrder.getWoNo(),
                workOrder.getStatus().name());
    }
}
