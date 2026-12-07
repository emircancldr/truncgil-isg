package com.truncgil.isg.workorder.domain;

import com.truncgil.isg.shared.domain.UuidV7;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

/** One period in which a person held the work; kept for performance reports. */
@Entity
@Table(name = "work_order_assignment")
public class WorkOrderAssignment {

    @Id
    private UUID id;

    @Column(nullable = false, updatable = false)
    private UUID unitId;

    @Column(nullable = false, updatable = false)
    private UUID assigneeId;

    @Column(updatable = false)
    private UUID assignedBy;

    @Column(nullable = false, updatable = false)
    private Instant assignedAt;

    private Instant endedAt;

    @Column(length = 500)
    private String endReason;

    protected WorkOrderAssignment() {
    }

    WorkOrderAssignment(UUID unitId, UUID assigneeId, UUID assignedBy, Instant assignedAt) {
        this.id = UuidV7.generate();
        this.unitId = unitId;
        this.assigneeId = assigneeId;
        this.assignedBy = assignedBy;
        this.assignedAt = assignedAt;
    }

    void end(Instant at, String reason) {
        this.endedAt = at;
        this.endReason = reason;
    }

    public boolean isCurrent() {
        return endedAt == null;
    }

    public UUID getId() {
        return id;
    }

    public UUID getUnitId() {
        return unitId;
    }

    public UUID getAssigneeId() {
        return assigneeId;
    }

    public UUID getAssignedBy() {
        return assignedBy;
    }

    public Instant getAssignedAt() {
        return assignedAt;
    }

    public Instant getEndedAt() {
        return endedAt;
    }

    public String getEndReason() {
        return endReason;
    }
}
