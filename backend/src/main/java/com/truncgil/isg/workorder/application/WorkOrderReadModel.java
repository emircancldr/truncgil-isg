package com.truncgil.isg.workorder.application;

import com.truncgil.isg.shared.application.CurrentUser;
import com.truncgil.isg.workorder.Deadline;
import com.truncgil.isg.workorder.WorkOrderClosures;
import com.truncgil.isg.workorder.WorkOrderContacts;
import com.truncgil.isg.workorder.WorkOrderDeadlines;
import com.truncgil.isg.workorder.WorkOrderVisibility;
import com.truncgil.isg.workorder.domain.WorkOrderReportRepository;
import com.truncgil.isg.workorder.domain.WorkOrderRepository;
import com.truncgil.isg.workorder.domain.WorkOrderStatus;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Work order reads offered to the SLA, activity, notification and report modules. */
@Service
@Transactional(readOnly = true)
class WorkOrderReadModel
        implements WorkOrderDeadlines, WorkOrderVisibility, WorkOrderContacts, WorkOrderClosures {

    private final WorkOrderQueries queries;
    private final WorkOrderRepository workOrders;
    private final WorkOrderReportRepository links;
    private final WorkOrderAccess access;

    WorkOrderReadModel(WorkOrderQueries queries, WorkOrderRepository workOrders,
            WorkOrderReportRepository links, WorkOrderAccess access) {
        this.queries = queries;
        this.workOrders = workOrders;
        this.links = links;
        this.access = access;
    }

    @Override
    public List<Deadline> candidates(Instant responseHorizon, Instant now) {
        return queries.deadlineCandidates(responseHorizon, now).stream()
                .map(w -> new Deadline(w.getId(), w.getWoNo(), w.getUnitId(),
                        w.getPriority().name(), w.getCreatedAt(), w.getStartedAt(),
                        w.getResolvedAt(), w.getResponseDueAt(), w.getResolutionDueAt()))
                .toList();
    }

    @Override
    public void requireVisible(UUID workOrderId, CurrentUser user) {
        access.loadVisible(workOrderId, user);
    }

    @Override
    public boolean canSeeReport(UUID reportId, CurrentUser user) {
        return links.findByIdReportIdAndUnlinkedAtIsNull(reportId)
                .flatMap(link -> workOrders.findById(link.getWorkOrderId()))
                .map(workOrder -> access.canSee(user, workOrder))
                .orElse(false);
    }

    @Override
    public Optional<Contact> find(UUID workOrderId) {
        return workOrders.findById(workOrderId).map(w -> new Contact(w.getId(), w.getWoNo(),
                w.getUnitId(), w.getAssigneeId(), w.getCreatedBy()));
    }

    @Override
    public Optional<Closure> forReport(UUID reportId) {
        return links.findByIdReportIdAndUnlinkedAtIsNull(reportId)
                .flatMap(link -> workOrders.findById(link.getWorkOrderId()))
                .filter(w -> w.getStatus() == WorkOrderStatus.CLOSED)
                .map(w -> new Closure(w.getId(), w.getWoNo(), w.getResolvedAt(),
                        w.getClosedAt(), w.getResolutionNote()));
    }
}
