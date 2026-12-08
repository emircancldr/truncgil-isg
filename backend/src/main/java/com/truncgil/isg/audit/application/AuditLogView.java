package com.truncgil.isg.audit.application;

import java.time.Instant;
import java.util.UUID;
import tools.jackson.databind.JsonNode;

/** An audit log row as the administrator sees it, with the actor's name joined in. */
public record AuditLogView(long id, UUID actorId, String actorName, String action,
        String entityType, String entityId, JsonNode before, JsonNode after, String ipAddress,
        String userAgent, Instant occurredAt) {
}
