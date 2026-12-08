package com.truncgil.isg.audit.application;

import java.time.Instant;
import java.util.UUID;

/** Optional conditions of the audit log search; null switches a condition off. */
public record AuditLogFilter(UUID actorId, String action, String entityType, String entityId,
        Instant from, Instant to) {
}
