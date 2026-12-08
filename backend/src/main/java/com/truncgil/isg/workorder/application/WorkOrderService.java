package com.truncgil.isg.workorder.application;

import com.truncgil.isg.media.AttachmentInfo;
import com.truncgil.isg.media.Attachments;
import com.truncgil.isg.media.MediaKind;
import com.truncgil.isg.organization.UnitDirectory;
import com.truncgil.isg.organization.UnitRef;
import com.truncgil.isg.shared.domain.BusinessRuleException;
import com.truncgil.isg.user.UnitMemberships;
import com.truncgil.isg.workorder.WorkOrderAssigned;
import com.truncgil.isg.workorder.WorkOrderCancelled;
import com.truncgil.isg.workorder.WorkOrderClosed;
import com.truncgil.isg.workorder.WorkOrderReopened;
import com.truncgil.isg.workorder.WorkOrderRerouted;
import com.truncgil.isg.workorder.WorkOrderResolved;
import com.truncgil.isg.workorder.WorkOrderReturned;
import com.truncgil.isg.workorder.application.WorkOrderCommands.Assign;
import com.truncgil.isg.workorder.application.WorkOrderCommands.ChangeDueDates;
import com.truncgil.isg.workorder.application.WorkOrderCommands.Hold;
import com.truncgil.isg.workorder.application.WorkOrderCommands.Reason;
import com.truncgil.isg.workorder.application.WorkOrderCommands.Reroute;
import com.truncgil.isg.workorder.application.WorkOrderCommands.Resolve;
import com.truncgil.isg.workorder.application.WorkOrderViews.WorkOrderDetail;
import com.truncgil.isg.workorder.domain.WorkOrderActor;
import com.truncgil.isg.workorder.domain.WorkOrderReport;
import com.truncgil.isg.workorder.domain.WorkOrderReportRepository;
import com.truncgil.isg.workorder.domain.WorkOrderStatus;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Work order commands. The work order applies the transition table (403 for the wrong role, 409
 * for the wrong state); {@link WorkOrderCommandRunner} handles loading, versions and the
 * timeline. Each command publishes its own event for the modules that react to it.
 */
@Service
@Transactional
public class WorkOrderService {

    private final WorkOrderCommandRunner runner;
    private final WorkOrderReportRepository links;
    private final UnitMemberships memberships;
    private final UnitDirectory units;
    private final Attachments attachments;
    private final ApplicationEventPublisher events;

    WorkOrderService(WorkOrderCommandRunner runner, WorkOrderReportRepository links,
            UnitMemberships memberships, UnitDirectory units, Attachments attachments,
            ApplicationEventPublisher events) {
        this.runner = runner;
        this.links = links;
        this.memberships = memberships;
        this.units = units;
        this.attachments = attachments;
        this.events = events;
    }

    public WorkOrderDetail assign(UUID id, int version, Assign command) {
        return execute(id, version, "ASSIGN", (wo, user, actors, now) -> {
            boolean reassign = wo.getStatus() == WorkOrderStatus.ASSIGNED;
            wo.assign(command.assigneeId(), user.id(), now, actors);
            if (!memberships.isActiveMember(command.assigneeId(), wo.getUnitId())) {
                throw new BusinessRuleException("INVALID_ASSIGNEE",
                        "The work can only be assigned to an active member of the unit.");
            }
            events.publishEvent(new WorkOrderAssigned(wo.getId(), wo.getWoNo(), wo.getUnitId(),
                    command.assigneeId(), user.id()));
            return Map.of("assigneeId", command.assigneeId().toString(),
                    "reassigned", Boolean.toString(reassign));
        });
    }

    public WorkOrderDetail returnToOhs(UUID id, int version, Reason command) {
        return execute(id, version, "RETURN", (wo, user, actors, now) -> {
            wo.returnToOhs(command.reason(), now, actors);
            events.publishEvent(new WorkOrderReturned(wo.getId(), wo.getWoNo(), wo.getUnitId(),
                    command.reason(), user.id()));
            return Map.of("reason", command.reason());
        });
    }

    public WorkOrderDetail reroute(UUID id, int version, Reroute command) {
        return execute(id, version, "REROUTE", (wo, user, actors, now) -> {
            UUID previousUnit = wo.getUnitId();
            wo.reroute(command.unitId(), actors);
            if (units.findById(command.unitId()).filter(UnitRef::active).isEmpty()) {
                throw new BusinessRuleException("INVALID_UNIT", "Choose an active unit.");
            }
            events.publishEvent(new WorkOrderRerouted(wo.getId(), wo.getWoNo(), previousUnit,
                    command.unitId(), user.id()));
            return Map.of("fromUnitId", previousUnit.toString(),
                    "toUnitId", command.unitId().toString());
        });
    }

    public WorkOrderDetail start(UUID id, int version) {
        return execute(id, version, "START", (wo, user, actors, now) -> {
            wo.start(now, actors);
            return Map.of();
        });
    }

    public WorkOrderDetail hold(UUID id, int version, Hold command) {
        return execute(id, version, "HOLD", (wo, user, actors, now) -> {
            wo.hold(command.reason(), command.note(), user.id(), now, actors);
            return command.note() == null || command.note().isBlank()
                    ? Map.of("holdReason", command.reason().name())
                    : Map.of("holdReason", command.reason().name(), "note", command.note());
        });
    }

    public WorkOrderDetail resume(UUID id, int version) {
        return execute(id, version, "RESUME", (wo, user, actors, now) -> {
            wo.resume(now, actors);
            return Map.of();
        });
    }

    /** The evidence photos are linked in the same transaction; a refused resolve unlinks them. */
    public WorkOrderDetail resolve(UUID id, int version, Resolve command) {
        return execute(id, version, "RESOLVE", (wo, user, actors, now) -> {
            List<AttachmentInfo> evidence = actors.contains(WorkOrderActor.ASSIGNEE)
                    ? attachments.linkToWorkOrder(wo.getId(), user.id(), command.attachmentIds())
                    : List.of();
            int photos = (int) evidence.stream().filter(a -> a.kind() == MediaKind.PHOTO).count();
            wo.resolve(command.resolutionNote(), photos, now, actors);
            events.publishEvent(new WorkOrderResolved(wo.getId(), wo.getWoNo(),
                    wo.getAssigneeId()));
            return Map.of("resolutionNote", command.resolutionNote(),
                    "evidencePhotos", Integer.toString(photos));
        });
    }

    public WorkOrderDetail verify(UUID id, int version) {
        return execute(id, version, "VERIFY", (wo, user, actors, now) -> {
            wo.verify(user.id(), now, actors);
            events.publishEvent(new WorkOrderClosed(wo.getId(), wo.getWoNo(),
                    activeReportIds(wo.getId()), user.id()));
            return Map.of();
        });
    }

    public WorkOrderDetail reopen(UUID id, int version, Reason command) {
        return execute(id, version, "REOPEN", (wo, user, actors, now) -> {
            wo.reopen(command.reason(), actors);
            events.publishEvent(new WorkOrderReopened(wo.getId(), wo.getWoNo(), wo.getUnitId(),
                    wo.getAssigneeId(), command.reason(), user.id()));
            return Map.of("reason", command.reason());
        });
    }

    /** Cancels the work order and unlinks its reports, which go back to review. */
    public WorkOrderDetail cancel(UUID id, int version, Reason command) {
        return execute(id, version, "CANCEL", (wo, user, actors, now) -> {
            wo.cancel(command.reason(), now, actors);
            List<WorkOrderReport> active =
                    links.findByIdWorkOrderIdAndUnlinkedAtIsNullOrderByLinkedAtAsc(wo.getId());
            active.forEach(link -> link.unlink(now));
            events.publishEvent(new WorkOrderCancelled(wo.getId(), wo.getWoNo(),
                    active.stream().map(WorkOrderReport::getReportId).toList(),
                    command.reason(), user.id()));
            return Map.of("reason", command.reason());
        });
    }

    public WorkOrderDetail changeDueDates(UUID id, int version, ChangeDueDates command) {
        return execute(id, version, "CHANGE_DUE_DATES", (wo, user, actors, now) -> {
            Map<String, String> details = Map.of("reason", command.reason(),
                    "previousResponseDueAt", wo.getResponseDueAt().toString(),
                    "previousResolutionDueAt", wo.getResolutionDueAt().toString(),
                    "responseDueAt", command.responseDueAt().toString(),
                    "resolutionDueAt", command.resolutionDueAt().toString());
            wo.changeDueDates(command.responseDueAt(), command.resolutionDueAt(),
                    command.reason(), actors);
            return details;
        });
    }

    private WorkOrderDetail execute(UUID id, int version, String action,
            WorkOrderCommandRunner.Command command) {
        return runner.run(id, version, action, command);
    }

    private List<UUID> activeReportIds(UUID workOrderId) {
        return links.findByIdWorkOrderIdAndUnlinkedAtIsNullOrderByLinkedAtAsc(workOrderId)
                .stream().map(WorkOrderReport::getReportId).toList();
    }
}
