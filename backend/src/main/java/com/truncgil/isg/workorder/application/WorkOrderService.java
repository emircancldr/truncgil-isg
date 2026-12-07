package com.truncgil.isg.workorder.application;

import com.truncgil.isg.media.AttachmentInfo;
import com.truncgil.isg.media.Attachments;
import com.truncgil.isg.media.MediaKind;
import com.truncgil.isg.organization.UnitDirectory;
import com.truncgil.isg.organization.UnitRef;
import com.truncgil.isg.shared.application.CurrentUser;
import com.truncgil.isg.shared.application.CurrentUserProvider;
import com.truncgil.isg.shared.domain.BusinessRuleException;
import com.truncgil.isg.user.UnitMemberships;
import com.truncgil.isg.workorder.WorkOrderAssigned;
import com.truncgil.isg.workorder.WorkOrderCancelled;
import com.truncgil.isg.workorder.WorkOrderClosed;
import com.truncgil.isg.workorder.WorkOrderResolved;
import com.truncgil.isg.workorder.WorkOrderReturned;
import com.truncgil.isg.workorder.application.WorkOrderCommands.Assign;
import com.truncgil.isg.workorder.application.WorkOrderCommands.Hold;
import com.truncgil.isg.workorder.application.WorkOrderCommands.Reason;
import com.truncgil.isg.workorder.application.WorkOrderCommands.Reroute;
import com.truncgil.isg.workorder.application.WorkOrderCommands.Resolve;
import com.truncgil.isg.workorder.application.WorkOrderViews.WorkOrderDetail;
import com.truncgil.isg.workorder.domain.WorkOrder;
import com.truncgil.isg.workorder.domain.WorkOrderActor;
import com.truncgil.isg.workorder.domain.WorkOrderReport;
import com.truncgil.isg.workorder.domain.WorkOrderReportRepository;
import com.truncgil.isg.workorder.domain.WorkOrderRepository;
import java.time.Clock;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.function.BiConsumer;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Work order commands. Each one loads a work order the caller may see (404 otherwise), checks
 * the version the client read (409 when stale), lets the work order apply the transition table
 * (403 for the wrong role, 409 for the wrong state) and publishes the matching event.
 */
@Service
@Transactional
public class WorkOrderService {

    private final WorkOrderRepository workOrders;
    private final WorkOrderReportRepository links;
    private final WorkOrderAccess access;
    private final UnitMemberships memberships;
    private final UnitDirectory units;
    private final Attachments attachments;
    private final CurrentUserProvider currentUser;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    WorkOrderService(WorkOrderRepository workOrders, WorkOrderReportRepository links,
            WorkOrderAccess access, UnitMemberships memberships, UnitDirectory units,
            Attachments attachments, CurrentUserProvider currentUser,
            ApplicationEventPublisher events, Clock clock) {
        this.workOrders = workOrders;
        this.links = links;
        this.access = access;
        this.memberships = memberships;
        this.units = units;
        this.attachments = attachments;
        this.currentUser = currentUser;
        this.events = events;
        this.clock = clock;
    }

    public WorkOrderDetail assign(UUID id, int version, Assign command) {
        return execute(id, version, (wo, ctx) -> {
            wo.assign(command.assigneeId(), ctx.user().id(), clock.instant(), ctx.actors());
            if (!memberships.isActiveMember(command.assigneeId(), wo.getUnitId())) {
                throw new BusinessRuleException("INVALID_ASSIGNEE",
                        "The work can only be assigned to an active member of the unit.");
            }
            events.publishEvent(new WorkOrderAssigned(wo.getId(), wo.getWoNo(), wo.getUnitId(),
                    command.assigneeId(), ctx.user().id()));
        });
    }

    public WorkOrderDetail returnToOhs(UUID id, int version, Reason command) {
        return execute(id, version, (wo, ctx) -> {
            wo.returnToOhs(command.reason(), clock.instant(), ctx.actors());
            events.publishEvent(new WorkOrderReturned(wo.getId(), wo.getWoNo(), wo.getUnitId(),
                    command.reason(), ctx.user().id()));
        });
    }

    public WorkOrderDetail reroute(UUID id, int version, Reroute command) {
        return execute(id, version, (wo, ctx) -> {
            wo.reroute(command.unitId(), ctx.actors());
            if (units.findById(command.unitId()).filter(UnitRef::active).isEmpty()) {
                throw new BusinessRuleException("INVALID_UNIT", "Choose an active unit.");
            }
        });
    }

    public WorkOrderDetail start(UUID id, int version) {
        return execute(id, version, (wo, ctx) -> wo.start(clock.instant(), ctx.actors()));
    }

    public WorkOrderDetail hold(UUID id, int version, Hold command) {
        return execute(id, version, (wo, ctx) -> wo.hold(command.reason(), command.note(),
                ctx.user().id(), clock.instant(), ctx.actors()));
    }

    public WorkOrderDetail resume(UUID id, int version) {
        return execute(id, version, (wo, ctx) -> wo.resume(clock.instant(), ctx.actors()));
    }

    /** The evidence photos are linked in the same transaction; a refused resolve unlinks them. */
    public WorkOrderDetail resolve(UUID id, int version, Resolve command) {
        return execute(id, version, (wo, ctx) -> {
            List<AttachmentInfo> evidence = ctx.actors().contains(WorkOrderActor.ASSIGNEE)
                    ? attachments.linkToWorkOrder(wo.getId(), ctx.user().id(),
                            command.attachmentIds())
                    : List.of();
            int photos = (int) evidence.stream().filter(a -> a.kind() == MediaKind.PHOTO).count();
            wo.resolve(command.resolutionNote(), photos, clock.instant(), ctx.actors());
            events.publishEvent(new WorkOrderResolved(wo.getId(), wo.getWoNo(),
                    wo.getAssigneeId()));
        });
    }

    public WorkOrderDetail verify(UUID id, int version) {
        return execute(id, version, (wo, ctx) -> {
            wo.verify(ctx.user().id(), clock.instant(), ctx.actors());
            events.publishEvent(new WorkOrderClosed(wo.getId(), wo.getWoNo(),
                    activeReportIds(wo.getId()), ctx.user().id()));
        });
    }

    public WorkOrderDetail reopen(UUID id, int version, Reason command) {
        return execute(id, version, (wo, ctx) -> wo.reopen(command.reason(), ctx.actors()));
    }

    /** Cancels the work order and unlinks its reports, which go back to review. */
    public WorkOrderDetail cancel(UUID id, int version, Reason command) {
        return execute(id, version, (wo, ctx) -> {
            wo.cancel(command.reason(), clock.instant(), ctx.actors());
            List<WorkOrderReport> active =
                    links.findByIdWorkOrderIdAndUnlinkedAtIsNullOrderByLinkedAtAsc(wo.getId());
            active.forEach(link -> link.unlink(clock.instant()));
            events.publishEvent(new WorkOrderCancelled(wo.getId(), wo.getWoNo(),
                    active.stream().map(WorkOrderReport::getReportId).toList(),
                    command.reason(), ctx.user().id()));
        });
    }

    private record Context(CurrentUser user, Set<WorkOrderActor> actors) {
    }

    private WorkOrderDetail execute(UUID id, int version,
            BiConsumer<WorkOrder, Context> command) {
        CurrentUser user = currentUser.require();
        WorkOrder workOrder = access.loadVisible(id, user);
        workOrder.checkVersion(version);
        command.accept(workOrder, new Context(user, access.actors(user, workOrder)));
        WorkOrder saved = workOrders.saveAndFlush(workOrder);
        return WorkOrderDetail.of(saved,
                links.findByIdWorkOrderIdAndUnlinkedAtIsNullOrderByLinkedAtAsc(id),
                attachments.forWorkOrder(id));
    }

    private List<UUID> activeReportIds(UUID workOrderId) {
        return links.findByIdWorkOrderIdAndUnlinkedAtIsNullOrderByLinkedAtAsc(workOrderId)
                .stream().map(WorkOrderReport::getReportId).toList();
    }
}
