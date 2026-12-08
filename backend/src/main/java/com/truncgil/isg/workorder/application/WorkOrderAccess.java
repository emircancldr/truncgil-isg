package com.truncgil.isg.workorder.application;

import com.truncgil.isg.shared.application.AuditTrail;
import com.truncgil.isg.shared.application.CurrentUser;
import com.truncgil.isg.shared.domain.NotFoundException;
import com.truncgil.isg.user.UnitMemberships;
import com.truncgil.isg.workorder.domain.WorkOrder;
import com.truncgil.isg.workorder.domain.WorkOrderActor;
import com.truncgil.isg.workorder.domain.WorkOrderRepository;
import java.util.EnumSet;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Component;

/**
 * Who sees a work order and which parts they play in it. OHS specialists and executives see all
 * work orders, unit managers those of their units and staff the ones assigned to them; anything
 * else answers 404 as if it did not exist and is written to the audit log (implementation plan,
 * section 13.2).
 */
@Component
class WorkOrderAccess {

    static final String VERIFY = "workorder.verify";
    static final String ASSIGN = "workorder.assign";
    static final String WORK = "workorder.work";
    static final String READ_ALL = "workorder.read.all";
    static final String AUDIT_ENTITY = "WORK_ORDER";

    private final WorkOrderRepository workOrders;
    private final UnitMemberships memberships;
    private final AuditTrail audit;

    WorkOrderAccess(WorkOrderRepository workOrders, UnitMemberships memberships,
            AuditTrail audit) {
        this.workOrders = workOrders;
        this.memberships = memberships;
        this.audit = audit;
    }

    /** The work order if the user may see it. */
    WorkOrder loadVisible(UUID id, CurrentUser user) {
        WorkOrder workOrder = workOrders.findById(id)
                .orElseThrow(() -> new NotFoundException("Work order", id));
        if (!canSee(user, workOrder)) {
            audit.accessDenied(AUDIT_ENTITY, id);
            throw new NotFoundException("Work order", id);
        }
        return workOrder;
    }

    Set<WorkOrderActor> actors(CurrentUser user, WorkOrder workOrder) {
        Set<WorkOrderActor> actors = EnumSet.noneOf(WorkOrderActor.class);
        if (user.has(VERIFY)) {
            actors.add(WorkOrderActor.OHS_SPECIALIST);
        }
        if (user.has(ASSIGN)
                && memberships.managedUnitIds(user.id()).contains(workOrder.getUnitId())) {
            actors.add(WorkOrderActor.UNIT_MANAGER);
        }
        if (user.has(WORK) && user.id().equals(workOrder.getAssigneeId())) {
            actors.add(WorkOrderActor.ASSIGNEE);
        }
        return actors;
    }

    /** Actors for opening a work order, which has no unit or assignee yet. */
    static Set<WorkOrderActor> openingActors(CurrentUser user) {
        return user.has(VERIFY)
                ? EnumSet.of(WorkOrderActor.OHS_SPECIALIST)
                : EnumSet.noneOf(WorkOrderActor.class);
    }

    boolean canSee(CurrentUser user, WorkOrder workOrder) {
        return user.has(READ_ALL)
                || user.id().equals(workOrder.getAssigneeId())
                || memberships.managedUnitIds(user.id()).contains(workOrder.getUnitId());
    }
}
