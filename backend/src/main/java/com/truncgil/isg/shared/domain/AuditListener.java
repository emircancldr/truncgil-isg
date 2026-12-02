package com.truncgil.isg.shared.domain;

import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import java.time.Instant;
import java.util.UUID;

/**
 * Fills the audit columns of {@link BaseEntity}. Hibernate creates it through the Spring bean
 * container, so the {@link CurrentAuditor} implementation is injected by constructor.
 */
public class AuditListener {

    private final CurrentAuditor auditor;

    public AuditListener(CurrentAuditor auditor) {
        this.auditor = auditor;
    }

    @PrePersist
    void onCreate(Object entity) {
        if (entity instanceof BaseEntity base) {
            base.markCreated(currentUser(), Instant.now());
        }
    }

    @PreUpdate
    void onUpdate(Object entity) {
        if (entity instanceof BaseEntity base) {
            base.markUpdated(currentUser(), Instant.now());
        }
    }

    private UUID currentUser() {
        return auditor.currentUserId().orElse(null);
    }
}
