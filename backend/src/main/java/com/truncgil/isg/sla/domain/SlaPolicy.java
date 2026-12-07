package com.truncgil.isg.sla.domain;

import com.truncgil.isg.shared.domain.BaseEntity;
import com.truncgil.isg.shared.domain.Priority;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.Duration;
import java.time.Instant;

/**
 * Response and resolution times of one priority. The clock starts when the work order is
 * opened and does not stop while the work is on hold, because the risk stays on site.
 */
@Entity
@Table(name = "sla_policy")
public class SlaPolicy extends BaseEntity {

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false, length = 2)
    private Priority priority;

    @Column(nullable = false, length = 100)
    private String name;

    private int responseMinutes;

    private int resolutionMinutes;

    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    protected SlaPolicy() {
    }

    public Instant responseDue(Instant openedAt) {
        return openedAt.plus(Duration.ofMinutes(responseMinutes));
    }

    public Instant resolutionDue(Instant openedAt) {
        return openedAt.plus(Duration.ofMinutes(resolutionMinutes));
    }

    public Priority getPriority() {
        return priority;
    }

    public String getName() {
        return name;
    }

    public int getResponseMinutes() {
        return responseMinutes;
    }

    public int getResolutionMinutes() {
        return resolutionMinutes;
    }

    public boolean isActive() {
        return active;
    }
}
