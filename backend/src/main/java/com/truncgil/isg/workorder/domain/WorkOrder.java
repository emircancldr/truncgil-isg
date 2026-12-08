package com.truncgil.isg.workorder.domain;

import com.truncgil.isg.shared.domain.BaseEntity;
import com.truncgil.isg.shared.domain.BusinessRuleException;
import com.truncgil.isg.shared.domain.ConflictException;
import com.truncgil.isg.shared.domain.ForbiddenException;
import com.truncgil.isg.shared.domain.Priority;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/**
 * A repair job for a unit. Every state change goes through {@link WorkOrderCommand}, which
 * checks the starting state and the caller's role; the methods here check the conditions of
 * each command. Assignment and hold history belong to the work order.
 *
 * <p>Longer than the 200 line guideline on purpose: it is the aggregate root of twelve commands
 * and splitting it would scatter one state machine over several classes.
 */
@Entity
@Table(name = "work_order")
public class WorkOrder extends BaseEntity {

    @Column(nullable = false, updatable = false, length = 20)
    private String woNo;

    @Column(nullable = false, length = 150)
    private String title;

    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private WorkOrderStatus status;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false, length = 2)
    private Priority priority;

    @Column(nullable = false)
    private UUID unitId;

    private UUID assigneeId;

    private UUID categoryId;

    private UUID locationId;

    private UUID equipmentId;

    @Column(nullable = false, updatable = false)
    private UUID slaPolicyId;

    @Column(nullable = false)
    private Instant responseDueAt;

    @Column(nullable = false)
    private Instant resolutionDueAt;

    private String interimMeasure;

    private String resolutionNote;

    private Instant startedAt;

    private Instant resolvedAt;

    private Instant closedAt;

    private UUID closedBy;

    private short reopenCount;

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "work_order_id", nullable = false, updatable = false)
    @OrderBy("assignedAt")
    private List<WorkOrderAssignment> assignments = new ArrayList<>();

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "work_order_id", nullable = false, updatable = false)
    @OrderBy("startedAt")
    private List<WorkOrderHold> holds = new ArrayList<>();

    protected WorkOrder() {
    }

    private WorkOrder(Opening opening) {
        this.woNo = opening.woNo();
        this.title = opening.title();
        this.description = opening.description();
        this.priority = opening.priority();
        this.unitId = opening.unitId();
        this.categoryId = opening.categoryId();
        this.locationId = opening.locationId();
        this.equipmentId = opening.equipmentId();
        this.slaPolicyId = opening.slaPolicyId();
        this.responseDueAt = opening.responseDueAt();
        this.resolutionDueAt = opening.resolutionDueAt();
        this.interimMeasure = blankToNull(opening.interimMeasure());
        this.status = WorkOrderStatus.OPEN;
    }

    /** Everything a new work order is made of. */
    public record Opening(String woNo, String title, String description, Priority priority,
            UUID unitId, UUID categoryId, UUID locationId, UUID equipmentId, UUID slaPolicyId,
            Instant responseDueAt, Instant resolutionDueAt, String interimMeasure) {
    }

    /** Opens a work order; a P1 work order needs an interim measure. */
    public static WorkOrder open(Opening opening, Set<WorkOrderActor> actors) {
        WorkOrderCommand.CREATE.check(null, actors);
        if (opening.priority() == Priority.P1 && blankToNull(opening.interimMeasure()) == null) {
            throw rule("INTERIM_MEASURE_REQUIRED",
                    "P1 work orders need the interim measure taken until the repair.");
        }
        return new WorkOrder(opening);
    }

    /** Assigns an open work order, or hands an assigned one to another member of the unit. */
    public void assign(UUID assignee, UUID by, Instant now, Set<WorkOrderActor> actors) {
        WorkOrderCommand command = status == WorkOrderStatus.ASSIGNED
                ? WorkOrderCommand.REASSIGN
                : WorkOrderCommand.ASSIGN;
        WorkOrderStatus next = command.check(status, actors);
        if (assignee.equals(assigneeId)) {
            throw rule("SAME_ASSIGNEE", "The work is already assigned to this person.");
        }
        endAssignment(now, "REASSIGNED");
        assignments.add(new WorkOrderAssignment(unitId, assignee, by, now));
        this.assigneeId = assignee;
        this.status = next;
    }

    /** The unit gives the work back to OHS because it is not theirs; a reason is required. */
    public void returnToOhs(String reason, Instant now, Set<WorkOrderActor> actors) {
        WorkOrderStatus next = WorkOrderCommand.RETURN.check(status, actors);
        String text = required(reason, "REASON_REQUIRED", "Give the reason for returning.");
        endAssignment(now, text);
        this.assigneeId = null;
        this.status = next;
    }

    /** OHS sends a returned work order to another unit. */
    public void reroute(UUID newUnitId, Set<WorkOrderActor> actors) {
        WorkOrderStatus next = WorkOrderCommand.REROUTE.check(status, actors);
        if (newUnitId.equals(unitId)) {
            throw rule("SAME_UNIT", "Choose a different unit than the one that returned it.");
        }
        this.unitId = newUnitId;
        this.status = next;
    }

    public void start(Instant now, Set<WorkOrderActor> actors) {
        this.status = WorkOrderCommand.START.check(status, actors);
        if (startedAt == null) {
            startedAt = now;
        }
    }

    public void hold(HoldReason reason, String note, UUID by, Instant now,
            Set<WorkOrderActor> actors) {
        WorkOrderStatus next = WorkOrderCommand.HOLD.check(status, actors);
        if (reason == HoldReason.OTHER && blankToNull(note) == null) {
            throw rule("NOTE_REQUIRED", "Describe the reason when it is OTHER.");
        }
        holds.add(new WorkOrderHold(reason, blankToNull(note), now, by));
        this.status = next;
    }

    public void resume(Instant now, Set<WorkOrderActor> actors) {
        this.status = WorkOrderCommand.RESUME.check(status, actors);
        openHold().ifPresent(hold -> hold.end(now));
    }

    /** Finishes the repair; needs a resolution note and at least one "after" photo. */
    public void resolve(String note, int evidencePhotos, Instant now, Set<WorkOrderActor> actors) {
        WorkOrderStatus next = WorkOrderCommand.RESOLVE.check(status, actors);
        String text = required(note, "RESOLUTION_NOTE_REQUIRED", "Describe what was repaired.");
        if (evidencePhotos < 1) {
            throw rule("EVIDENCE_REQUIRED", "Add at least one photo taken after the repair.");
        }
        this.resolutionNote = text;
        this.resolvedAt = now;
        this.status = next;
    }

    /** OHS accepts the repair and closes the work order. */
    public void verify(UUID by, Instant now, Set<WorkOrderActor> actors) {
        this.status = WorkOrderCommand.VERIFY.check(status, actors);
        this.closedAt = now;
        this.closedBy = by;
        endAssignment(now, "CLOSED");
    }

    /** OHS rejects the repair; the work goes back to the same person. */
    public void reopen(String reason, Set<WorkOrderActor> actors) {
        WorkOrderStatus next = WorkOrderCommand.REOPEN.check(status, actors);
        required(reason, "REASON_REQUIRED", "Give the reason for sending the work back.");
        this.resolvedAt = null;
        this.reopenCount++;
        this.status = next;
    }

    public void cancel(String reason, Instant now, Set<WorkOrderActor> actors) {
        WorkOrderStatus next = WorkOrderCommand.CANCEL.check(status, actors);
        String text = required(reason, "REASON_REQUIRED", "Give the reason for cancelling.");
        openHold().ifPresent(hold -> hold.end(now));
        endAssignment(now, "CANCELLED: " + text);
        this.status = next;
    }

    /**
     * OHS moves the due dates, for example when a spare part has a known delivery date. Not a
     * state change, so it is outside the transition table; a reason is required.
     */
    public void changeDueDates(Instant newResponseDue, Instant newResolutionDue, String reason,
            Set<WorkOrderActor> actors) {
        if (!actors.contains(WorkOrderActor.OHS_SPECIALIST)) {
            throw new ForbiddenException("Only OHS specialists change due dates.");
        }
        if (status.isFinished()) {
            throw new ConflictException("INVALID_TRANSITION",
                    "Due dates of a " + status + " work order cannot change.");
        }
        required(reason, "REASON_REQUIRED", "Give the reason for changing the due dates.");
        if (newResolutionDue.isBefore(newResponseDue)) {
            throw rule("INVALID_DUE_DATES", "The resolution is due after the response.");
        }
        this.responseDueAt = newResponseDue;
        this.resolutionDueAt = newResolutionDue;
    }

    /**
     * Late when not started after the response due date or not resolved after the resolution
     * due date. Closed and cancelled work is never late.
     */
    public boolean isOverdue(Instant now) {
        if (status.isFinished()) {
            return false;
        }
        boolean responseLate = startedAt == null && now.isAfter(responseDueAt);
        boolean resolutionLate = resolvedAt == null && now.isAfter(resolutionDueAt);
        return responseLate || resolutionLate;
    }

    private void endAssignment(Instant now, String reason) {
        currentAssignment().ifPresent(a -> a.end(now, truncate(reason)));
    }

    public Optional<WorkOrderAssignment> currentAssignment() {
        return assignments.stream().filter(WorkOrderAssignment::isCurrent).findFirst();
    }

    public Optional<WorkOrderHold> openHold() {
        return holds.stream().filter(WorkOrderHold::isOpen).findFirst();
    }

    private static String required(String value, String code, String message) {
        String text = blankToNull(value);
        if (text == null) {
            throw rule(code, message);
        }
        return text;
    }

    private static String truncate(String text) {
        return text.length() <= 500 ? text : text.substring(0, 500);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }

    private static BusinessRuleException rule(String code, String message) {
        return new BusinessRuleException(code, message);
    }

    public String getWoNo() {
        return woNo;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public WorkOrderStatus getStatus() {
        return status;
    }

    public Priority getPriority() {
        return priority;
    }

    public UUID getUnitId() {
        return unitId;
    }

    public UUID getAssigneeId() {
        return assigneeId;
    }

    public UUID getCategoryId() {
        return categoryId;
    }

    public UUID getLocationId() {
        return locationId;
    }

    public UUID getEquipmentId() {
        return equipmentId;
    }

    public UUID getSlaPolicyId() {
        return slaPolicyId;
    }

    public Instant getResponseDueAt() {
        return responseDueAt;
    }

    public Instant getResolutionDueAt() {
        return resolutionDueAt;
    }

    public String getInterimMeasure() {
        return interimMeasure;
    }

    public String getResolutionNote() {
        return resolutionNote;
    }

    public Instant getStartedAt() {
        return startedAt;
    }

    public Instant getResolvedAt() {
        return resolvedAt;
    }

    public Instant getClosedAt() {
        return closedAt;
    }

    public UUID getClosedBy() {
        return closedBy;
    }

    public int getReopenCount() {
        return reopenCount;
    }

    public List<WorkOrderAssignment> getAssignments() {
        return Collections.unmodifiableList(assignments);
    }

    public List<WorkOrderHold> getHolds() {
        return Collections.unmodifiableList(holds);
    }
}
