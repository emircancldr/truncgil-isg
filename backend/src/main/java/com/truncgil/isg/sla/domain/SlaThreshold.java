package com.truncgil.isg.sla.domain;

import com.truncgil.isg.workorder.Deadline;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

/**
 * Escalation thresholds (implementation plan, section 5.5). Each knows when a work order
 * crosses it; the time is empty when the threshold no longer applies (the work was started or
 * resolved).
 */
public enum SlaThreshold {
    /**
     * Level 1: 75% of the response time is gone and the work has not started. Never later than
     * the response due date, even when the due date was moved before the opening.
     */
    RESPONSE_WARNING(1) {
        @Override
        Optional<Instant> crossesAt(Deadline d) {
            if (d.startedAt() != null) {
                return Optional.empty();
            }
            Duration window = Duration.between(d.openedAt(), d.responseDueAt());
            Instant warning = d.openedAt().plus(window.multipliedBy(3).dividedBy(4));
            return Optional.of(warning.isAfter(d.responseDueAt()) ? d.responseDueAt() : warning);
        }
    },
    /** Level 2: the response time is over and the work has not started. */
    RESPONSE_BREACH(2) {
        @Override
        Optional<Instant> crossesAt(Deadline d) {
            return d.startedAt() != null ? Optional.empty() : Optional.of(d.responseDueAt());
        }
    },
    /** Level 2: the resolution time is over and the work is not resolved. */
    RESOLUTION_BREACH(2) {
        @Override
        Optional<Instant> crossesAt(Deadline d) {
            return d.resolvedAt() != null ? Optional.empty() : Optional.of(d.resolutionDueAt());
        }
    },
    /** Level 3: twice the resolution time has passed and the work is not resolved. */
    RESOLUTION_CRITICAL(3) {
        @Override
        Optional<Instant> crossesAt(Deadline d) {
            Duration window = Duration.between(d.openedAt(), d.resolutionDueAt());
            return d.resolvedAt() != null ? Optional.empty()
                    : Optional.of(d.resolutionDueAt().plus(window));
        }
    };

    private final int level;

    SlaThreshold(int level) {
        this.level = level;
    }

    public int level() {
        return level;
    }

    abstract Optional<Instant> crossesAt(Deadline deadline);

    /** The moment the threshold was crossed, if it applies and that moment is not after now. */
    public Optional<Instant> crossed(Deadline deadline, Instant now) {
        return crossesAt(deadline).filter(at -> !at.isAfter(now));
    }
}
