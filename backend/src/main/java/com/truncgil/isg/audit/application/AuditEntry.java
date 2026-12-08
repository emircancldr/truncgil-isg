package com.truncgil.isg.audit.application;

import java.time.Instant;
import java.util.UUID;

/**
 * One audit log row before it is stored. Snapshots are plain objects serialized to JSON.
 *
 * @param actorId the signed-in user, or null for system work
 */
public record AuditEntry(UUID actorId, String action, String entityType, String entityId,
        Object before, Object after, String ipAddress, String userAgent, Instant occurredAt) {
}
