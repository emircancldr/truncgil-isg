package com.truncgil.isg.workorder.application;

import com.truncgil.isg.shared.application.CurrentUser;
import com.truncgil.isg.workorder.Deadline;
import com.truncgil.isg.workorder.WorkOrderDeadlines;
import com.truncgil.isg.workorder.WorkOrderVisibility;
import com.truncgil.isg.workorder.domain.WorkOrderRepository;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Work order reads offered to the SLA and activity modules. */
@Service
@Transactional(readOnly = true)
class WorkOrderReadModel implements WorkOrderDeadlines, WorkOrderVisibility {

    private final WorkOrderQueries queries;
    private final WorkOrderRepository workOrders;
    private final WorkOrderAccess access;

    WorkOrderReadModel(WorkOrderQueries queries, WorkOrderRepository workOrders,
            WorkOrderAccess access) {
        this.queries = queries;
        this.workOrders = workOrders;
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
    public boolean isVisible(UUID workOrderId, CurrentUser user) {
        return workOrders.findById(workOrderId).filter(w -> access.canSee(user, w)).isPresent();
    }
}
