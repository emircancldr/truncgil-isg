package com.truncgil.isg.audit.infrastructure;

import com.truncgil.isg.audit.application.AuditEntry;
import com.truncgil.isg.audit.application.AuditLogFilter;
import com.truncgil.isg.audit.application.AuditLogStore;
import com.truncgil.isg.audit.application.AuditLogView;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Audit log in plain SQL. The search statement is fixed; a filter that is not set is passed as
 * null and switches its condition off.
 */
@Component
class JdbcAuditLogStore implements AuditLogStore {

    private static final String SEARCH = """
            SELECT a.id, a.actor_id, u.full_name AS actor_name, a.action, a.entity_type,
                   a.entity_id, coalesce(s.full_name, r.report_no, w.wo_no) AS entity_name,
                   a.before_data::text AS before_data,
                   a.after_data::text AS after_data, host(a.ip_address) AS ip_address,
                   a.user_agent, a.occurred_at
            FROM audit_log a
            LEFT JOIN app_user u ON u.id = a.actor_id
            LEFT JOIN app_user s
                   ON s.id = CASE a.entity_type WHEN 'USER' THEN a.entity_id::uuid END
            LEFT JOIN hazard_report r
                   ON r.id = CASE a.entity_type WHEN 'REPORT' THEN a.entity_id::uuid END
            LEFT JOIN work_order w
                   ON w.id = CASE a.entity_type WHEN 'WORK_ORDER' THEN a.entity_id::uuid END
            WHERE (CAST(:before AS bigint) IS NULL OR a.id < CAST(:before AS bigint))
              AND (CAST(:actorId AS uuid) IS NULL OR a.actor_id = CAST(:actorId AS uuid))
              AND (CAST(:action AS varchar) IS NULL OR a.action = CAST(:action AS varchar))
              AND (CAST(:entityType AS varchar) IS NULL
                   OR a.entity_type = CAST(:entityType AS varchar))
              AND (CAST(:entityId AS varchar) IS NULL
                   OR a.entity_id = CAST(:entityId AS varchar))
              AND (CAST(:from AS timestamptz) IS NULL
                   OR a.occurred_at >= CAST(:from AS timestamptz))
              AND (CAST(:to AS timestamptz) IS NULL OR a.occurred_at < CAST(:to AS timestamptz))
            ORDER BY a.id DESC
            LIMIT :limit""";

    private final JdbcClient jdbc;
    private final JsonMapper json;

    JdbcAuditLogStore(JdbcClient jdbc, JsonMapper json) {
        this.jdbc = jdbc;
        this.json = json;
    }

    @Override
    public void append(AuditEntry e) {
        jdbc.sql("""
                        INSERT INTO audit_log (actor_id, action, entity_type, entity_id,
                                               before_data, after_data, ip_address, user_agent,
                                               occurred_at)
                        VALUES (:actorId, :action, :entityType, :entityId,
                                CAST(:before AS jsonb), CAST(:after AS jsonb),
                                CAST(:ip AS inet), :userAgent, :at)""")
                .param("actorId", e.actorId())
                .param("action", e.action())
                .param("entityType", e.entityType())
                .param("entityId", e.entityId())
                .param("before", toJson(e.before()))
                .param("after", toJson(e.after()))
                .param("ip", e.ipAddress())
                .param("userAgent", e.userAgent())
                .param("at", Timestamp.from(e.occurredAt()))
                .update();
    }

    @Override
    public List<AuditLogView> search(AuditLogFilter f, Long beforeId, int limit) {
        Map<String, Object> params = new HashMap<>();
        params.put("before", beforeId);
        params.put("actorId", f.actorId());
        params.put("action", blankToNull(f.action()));
        params.put("entityType", blankToNull(f.entityType()));
        params.put("entityId", blankToNull(f.entityId()));
        params.put("from", timestamp(f.from()));
        params.put("to", timestamp(f.to()));
        params.put("limit", limit);
        return jdbc.sql(SEARCH).params(params).query(this::row).list();
    }

    private String toJson(Object snapshot) {
        return snapshot == null ? null : json.writeValueAsString(snapshot);
    }

    private JsonNode fromJson(String text) {
        return text == null ? null : json.readTree(text);
    }

    private AuditLogView row(ResultSet rs, int rowNum) throws SQLException {
        return new AuditLogView(rs.getLong("id"), rs.getObject("actor_id", UUID.class),
                rs.getString("actor_name"), rs.getString("action"), rs.getString("entity_type"),
                rs.getString("entity_id"), rs.getString("entity_name"),
                fromJson(rs.getString("before_data")),
                fromJson(rs.getString("after_data")), rs.getString("ip_address"),
                rs.getString("user_agent"), rs.getTimestamp("occurred_at").toInstant());
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }

    private static Timestamp timestamp(Instant instant) {
        return instant == null ? null : Timestamp.from(instant);
    }
}
