package com.truncgil.isg.workorder.domain;

import com.truncgil.isg.shared.domain.UuidV7;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

/** A pause of the work. The SLA clock keeps running; hold times are reported separately. */
@Entity
@Table(name = "work_order_hold")
public class WorkOrderHold {

    @Id
    private UUID id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false, length = 20)
    private HoldReason reason;

    @Column(updatable = false)
    private String note;

    @Column(nullable = false, updatable = false)
    private Instant startedAt;

    private Instant endedAt;

    @Column(updatable = false)
    private UUID createdBy;

    protected WorkOrderHold() {
    }

    WorkOrderHold(HoldReason reason, String note, Instant startedAt, UUID createdBy) {
        this.id = UuidV7.generate();
        this.reason = reason;
        this.note = note;
        this.startedAt = startedAt;
        this.createdBy = createdBy;
    }

    void end(Instant at) {
        this.endedAt = at;
    }

    public boolean isOpen() {
        return endedAt == null;
    }

    public UUID getId() {
        return id;
    }

    public HoldReason getReason() {
        return reason;
    }

    public String getNote() {
        return note;
    }

    public Instant getStartedAt() {
        return startedAt;
    }

    public Instant getEndedAt() {
        return endedAt;
    }

    public UUID getCreatedBy() {
        return createdBy;
    }
}
