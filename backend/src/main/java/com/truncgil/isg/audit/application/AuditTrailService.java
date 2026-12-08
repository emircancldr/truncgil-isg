package com.truncgil.isg.audit.application;

import com.truncgil.isg.shared.application.AuditTrail;
import com.truncgil.isg.shared.application.CurrentUser;
import com.truncgil.isg.shared.application.CurrentUserProvider;
import java.time.Clock;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Audit log entries with the actor, IP address and user agent of the current request. Changes
 * join the caller's transaction; refused access and personal data reads are written in their own
 * transaction, because the request around them fails or only reads.
 */
@Service
class AuditTrailService implements AuditTrail {

    static final String ACCESS_DENIED = "ACCESS_DENIED";
    static final String PERSONAL_DATA_VIEWED = "PERSONAL_DATA_VIEWED";

    private final AuditLogStore store;
    private final CurrentUserProvider currentUser;
    private final RequestOrigin origin;
    private final Clock clock;

    AuditTrailService(AuditLogStore store, CurrentUserProvider currentUser, RequestOrigin origin,
            Clock clock) {
        this.store = store;
        this.currentUser = currentUser;
        this.origin = origin;
        this.clock = clock;
    }

    @Override
    @Transactional
    public void changed(String action, String entityType, Object entityId, Object before,
            Object after) {
        append(action, entityType, entityId, before, after);
    }

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void accessDenied(String entityType, Object entityId) {
        append(ACCESS_DENIED, entityType, entityId, null, null);
    }

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void viewed(String entityType, Object entityId) {
        append(PERSONAL_DATA_VIEWED, entityType, entityId, null, null);
    }

    private void append(String action, String entityType, Object entityId, Object before,
            Object after) {
        UUID actorId = currentUser.current().map(CurrentUser::id).orElse(null);
        RequestOrigin.Origin from = origin.current().orElse(new RequestOrigin.Origin(null, null));
        store.append(new AuditEntry(actorId, action, entityType,
                entityId == null ? null : entityId.toString(), before, after, from.ipAddress(),
                from.userAgent(), clock.instant()));
    }
}
