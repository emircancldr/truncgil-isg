package com.truncgil.isg.workorder.domain;

import static com.truncgil.isg.workorder.domain.WorkOrderActor.ASSIGNEE;
import static com.truncgil.isg.workorder.domain.WorkOrderActor.OHS_SPECIALIST;
import static com.truncgil.isg.workorder.domain.WorkOrderActor.UNIT_MANAGER;
import static com.truncgil.isg.workorder.domain.WorkOrderStatus.ASSIGNED;
import static com.truncgil.isg.workorder.domain.WorkOrderStatus.CANCELLED;
import static com.truncgil.isg.workorder.domain.WorkOrderStatus.CLOSED;
import static com.truncgil.isg.workorder.domain.WorkOrderStatus.IN_PROGRESS;
import static com.truncgil.isg.workorder.domain.WorkOrderStatus.ON_HOLD;
import static com.truncgil.isg.workorder.domain.WorkOrderStatus.OPEN;
import static com.truncgil.isg.workorder.domain.WorkOrderStatus.RESOLVED;
import static com.truncgil.isg.workorder.domain.WorkOrderStatus.RETURNED;

import com.truncgil.isg.shared.domain.ConflictException;
import com.truncgil.isg.shared.domain.ForbiddenException;
import java.util.Collections;
import java.util.EnumSet;
import java.util.Set;

/**
 * The transition table (implementation plan, section 5.4): for each command the states it may
 * start from, the state it leads to and who may give it. The conditions of each command
 * (reason, evidence, unit membership...) are checked by {@link WorkOrder}.
 */
public enum WorkOrderCommand {
    CREATE(EnumSet.noneOf(WorkOrderStatus.class), OPEN, OHS_SPECIALIST),
    ASSIGN(EnumSet.of(OPEN), ASSIGNED, UNIT_MANAGER),
    REASSIGN(EnumSet.of(ASSIGNED), ASSIGNED, UNIT_MANAGER),
    RETURN(EnumSet.of(OPEN, ASSIGNED), RETURNED, UNIT_MANAGER),
    REROUTE(EnumSet.of(RETURNED), OPEN, OHS_SPECIALIST),
    START(EnumSet.of(ASSIGNED), IN_PROGRESS, ASSIGNEE),
    HOLD(EnumSet.of(IN_PROGRESS), ON_HOLD, ASSIGNEE, UNIT_MANAGER),
    RESUME(EnumSet.of(ON_HOLD), IN_PROGRESS, ASSIGNEE, UNIT_MANAGER),
    RESOLVE(EnumSet.of(IN_PROGRESS), RESOLVED, ASSIGNEE),
    VERIFY(EnumSet.of(RESOLVED), CLOSED, OHS_SPECIALIST),
    REOPEN(EnumSet.of(RESOLVED), IN_PROGRESS, OHS_SPECIALIST),
    CANCEL(EnumSet.complementOf(EnumSet.of(CLOSED, CANCELLED)), CANCELLED, OHS_SPECIALIST);

    private final Set<WorkOrderStatus> from;
    private final WorkOrderStatus to;
    private final Set<WorkOrderActor> actors;

    WorkOrderCommand(Set<WorkOrderStatus> from, WorkOrderStatus to, WorkOrderActor first,
            WorkOrderActor... others) {
        this.from = Collections.unmodifiableSet(from);
        this.to = to;
        this.actors = Collections.unmodifiableSet(EnumSet.of(first, others));
    }

    public Set<WorkOrderStatus> from() {
        return from;
    }

    public WorkOrderStatus to() {
        return to;
    }

    public Set<WorkOrderActor> actors() {
        return actors;
    }

    /** Whether the command may start from the state; {@code null} means "no work order yet". */
    public boolean allowedFrom(WorkOrderStatus status) {
        return status == null ? from.isEmpty() : from.contains(status);
    }

    public boolean permits(Set<WorkOrderActor> userActors) {
        return userActors.stream().anyMatch(actors::contains);
    }

    /**
     * Checks the role first and the state second, so a user without the role learns nothing
     * about the state.
     *
     * @return the state the work order moves to
     */
    public WorkOrderStatus check(WorkOrderStatus current, Set<WorkOrderActor> userActors) {
        if (!permits(userActors)) {
            throw new ForbiddenException("You may not give command " + name()
                    + " for this work order.");
        }
        if (!allowedFrom(current)) {
            throw new ConflictException("INVALID_TRANSITION", "Command " + name()
                    + " is not possible while the work order is " + current + ".");
        }
        return to;
    }
}
