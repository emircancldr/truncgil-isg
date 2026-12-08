package com.truncgil.isg.workorder.application;

import com.truncgil.isg.media.Attachments;
import com.truncgil.isg.shared.application.CurrentUser;
import com.truncgil.isg.shared.application.CurrentUserProvider;
import com.truncgil.isg.shared.domain.RecordScope;
import com.truncgil.isg.user.UnitMemberships;
import com.truncgil.isg.workorder.application.WorkOrderViews.WorkOrderDetail;
import com.truncgil.isg.workorder.application.WorkOrderViews.WorkOrderSummary;
import com.truncgil.isg.workorder.domain.WorkOrder;
import com.truncgil.isg.workorder.domain.WorkOrderReportRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Work order lists and details within the caller's scope: all, the managed units' or only the
 * caller's own (permissions {@code workorder.read.all/unit/own}).
 */
@Service
@Transactional(readOnly = true)
public class WorkOrderQueryService {

    /** Matches no unit; keeps the IN list valid for users without managed units. */
    private static final UUID NO_UNIT = new UUID(0, 0);

    private final WorkOrderQueries queries;
    private final WorkOrderAccess access;
    private final WorkOrderReportRepository links;
    private final UnitMemberships memberships;
    private final Attachments attachments;
    private final CurrentUserProvider currentUser;
    private final Clock clock;

    WorkOrderQueryService(WorkOrderQueries queries, WorkOrderAccess access,
            WorkOrderReportRepository links, UnitMemberships memberships,
            Attachments attachments, CurrentUserProvider currentUser, Clock clock) {
        this.queries = queries;
        this.access = access;
        this.links = links;
        this.memberships = memberships;
        this.attachments = attachments;
        this.currentUser = currentUser;
        this.clock = clock;
    }

    public Page<WorkOrderSummary> search(WorkOrderFilter filter, Pageable pageable) {
        CurrentUser user = currentUser.require();
        RecordScope scope = user.scopeFor("workorder.read");
        Set<UUID> unitIds = new HashSet<>();
        if (scope == RecordScope.UNIT) {
            unitIds.addAll(memberships.managedUnitIds(user.id()));
        }
        unitIds.add(NO_UNIT);
        Instant now = clock.instant();
        return queries.search(scope == RecordScope.ALL, unitIds, user.id(), filter.status(),
                filter.unitId(), filter.priority(), filter.assigneeId(), filter.overdue(), now,
                pageable).map(w -> WorkOrderSummary.of(w, now));
    }

    public WorkOrderDetail get(UUID id) {
        WorkOrder workOrder = access.loadVisible(id, currentUser.require());
        return WorkOrderDetail.of(workOrder,
                links.findByIdWorkOrderIdAndUnlinkedAtIsNullOrderByLinkedAtAsc(id),
                attachments.forWorkOrder(id), clock.instant());
    }
}
