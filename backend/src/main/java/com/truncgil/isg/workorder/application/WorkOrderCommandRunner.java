package com.truncgil.isg.workorder.application;

import com.truncgil.isg.media.Attachments;
import com.truncgil.isg.shared.application.CurrentUser;
import com.truncgil.isg.shared.application.CurrentUserProvider;
import com.truncgil.isg.workorder.WorkOrderActivity;
import com.truncgil.isg.workorder.application.WorkOrderViews.WorkOrderDetail;
import com.truncgil.isg.workorder.domain.WorkOrder;
import com.truncgil.isg.workorder.domain.WorkOrderActor;
import com.truncgil.isg.workorder.domain.WorkOrderReportRepository;
import com.truncgil.isg.workorder.domain.WorkOrderRepository;
import com.truncgil.isg.workorder.domain.WorkOrderStatus;
import java.time.Clock;
import java.time.Instant;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;

/**
 * The steps every work order command shares: load a work order the caller may see (404
 * otherwise), check the version the client read (409 when stale), apply the command, save,
 * publish a {@link WorkOrderActivity} for the timeline and return the new state.
 */
@Component
class WorkOrderCommandRunner {

    /** A command; returns what it did, for the timeline. */
    interface Command {
        Map<String, String> apply(WorkOrder workOrder, CurrentUser user,
                Set<WorkOrderActor> actors, Instant now);
    }

    private final WorkOrderRepository workOrders;
    private final WorkOrderReportRepository links;
    private final WorkOrderAccess access;
    private final Attachments attachments;
    private final CurrentUserProvider currentUser;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    WorkOrderCommandRunner(WorkOrderRepository workOrders, WorkOrderReportRepository links,
            WorkOrderAccess access, Attachments attachments, CurrentUserProvider currentUser,
            ApplicationEventPublisher events, Clock clock) {
        this.workOrders = workOrders;
        this.links = links;
        this.access = access;
        this.attachments = attachments;
        this.currentUser = currentUser;
        this.events = events;
        this.clock = clock;
    }

    WorkOrderDetail run(UUID id, int version, String action, Command command) {
        CurrentUser user = currentUser.require();
        WorkOrder workOrder = access.loadVisible(id, user);
        workOrder.checkVersion(version);
        WorkOrderStatus from = workOrder.getStatus();
        Instant now = clock.instant();
        Map<String, String> details =
                command.apply(workOrder, user, access.actors(user, workOrder), now);
        WorkOrder saved = workOrders.saveAndFlush(workOrder);
        events.publishEvent(new WorkOrderActivity(saved.getId(), saved.getWoNo(), action,
                from.name(), saved.getStatus().name(), user.id(), details, now));
        return WorkOrderDetail.of(saved,
                links.findByIdWorkOrderIdAndUnlinkedAtIsNullOrderByLinkedAtAsc(id),
                attachments.forWorkOrder(id), now);
    }
}
