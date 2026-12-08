package com.truncgil.isg.activity.infrastructure;

import com.truncgil.isg.activity.application.ActivityStore;
import com.truncgil.isg.activity.application.ActivityViews.CommentView;
import com.truncgil.isg.activity.application.ActivityViews.TimelineEntry;
import com.truncgil.isg.activity.domain.Subject;
import com.truncgil.isg.activity.domain.TimelineCursor;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

/**
 * Timeline and comments in plain SQL. The subject decides which of the two foreign keys is
 * filled; the other stays null, as the CHECK constraints require. Names of actors and authors
 * are joined in for display.
 */
@Component
class JdbcActivityStore implements ActivityStore {

    private static final TypeReference<Map<String, String>> DETAILS = new TypeReference<>() { };

    private final JdbcClient jdbc;
    private final JsonMapper json;

    JdbcActivityStore(JdbcClient jdbc, JsonMapper json) {
        this.jdbc = jdbc;
        this.json = json;
    }

    @Override
    public void append(Subject subject, UUID actorId, String eventType, String fromStatus,
            String toStatus, Map<String, String> details, Instant occurredAt) {
        jdbc.sql("""
                        INSERT INTO timeline_event (report_id, work_order_id, actor_id, event_type,
                                                    from_status, to_status, payload, occurred_at)
                        VALUES (:reportId, :workOrderId, :actorId, :type, :from, :to,
                                CAST(:payload AS jsonb), :at)""")
                .param("reportId", reportId(subject))
                .param("workOrderId", workOrderId(subject))
                .param("actorId", actorId)
                .param("type", eventType)
                .param("from", fromStatus)
                .param("to", toStatus)
                .param("payload", json.writeValueAsString(details == null ? Map.of() : details))
                .param("at", Timestamp.from(occurredAt))
                .update();
    }

    @Override
    public List<TimelineEntry> timeline(Subject subject, TimelineCursor after, int limit) {
        return jdbc.sql("""
                        SELECT t.id, t.event_type, t.from_status, t.to_status, t.actor_id,
                               u.full_name AS actor_name, t.payload::text AS payload,
                               t.occurred_at
                        FROM timeline_event t
                        LEFT JOIN app_user u ON u.id = t.actor_id
                        WHERE (t.report_id = :reportId OR t.work_order_id = :workOrderId)
                          AND (t.occurred_at, t.id) > (:afterAt, :afterId)
                        ORDER BY t.occurred_at, t.id
                        LIMIT :limit""")
                .param("reportId", reportId(subject))
                .param("workOrderId", workOrderId(subject))
                .param("afterAt", Timestamp.from(after.occurredAt()))
                .param("afterId", after.id())
                .param("limit", limit)
                .query(this::entry)
                .list();
    }

    @Override
    public CommentView addComment(Subject subject, UUID authorId, String body,
            Instant createdAt) {
        UUID id = jdbc.sql("""
                        INSERT INTO comment (report_id, work_order_id, author_id, body, created_at)
                        VALUES (:reportId, :workOrderId, :authorId, :body, :at)
                        RETURNING id""")
                .param("reportId", reportId(subject))
                .param("workOrderId", workOrderId(subject))
                .param("authorId", authorId)
                .param("body", body)
                .param("at", Timestamp.from(createdAt))
                .query(UUID.class)
                .single();
        return jdbc.sql("""
                        SELECT c.id, c.author_id, u.full_name AS author_name, c.body, c.created_at
                        FROM comment c JOIN app_user u ON u.id = c.author_id
                        WHERE c.id = :id""")
                .param("id", id)
                .query(JdbcActivityStore::comment)
                .single();
    }

    @Override
    public List<CommentView> comments(Subject subject, UUID after, int limit) {
        return jdbc.sql("""
                        SELECT c.id, c.author_id, u.full_name AS author_name, c.body, c.created_at
                        FROM comment c
                        JOIN app_user u ON u.id = c.author_id
                        WHERE (c.report_id = :reportId OR c.work_order_id = :workOrderId)
                          AND c.deleted_at IS NULL
                          AND (CAST(:after AS uuid) IS NULL OR c.id > CAST(:after AS uuid))
                        ORDER BY c.id
                        LIMIT :limit""")
                .param("reportId", reportId(subject))
                .param("workOrderId", workOrderId(subject))
                .param("after", after)
                .param("limit", limit)
                .query(JdbcActivityStore::comment)
                .list();
    }

    @Override
    public Set<UUID> commenterIds(Subject subject) {
        return new HashSet<>(jdbc.sql("""
                        SELECT DISTINCT c.author_id
                        FROM comment c
                        WHERE (c.report_id = :reportId OR c.work_order_id = :workOrderId)
                          AND c.deleted_at IS NULL""")
                .param("reportId", reportId(subject))
                .param("workOrderId", workOrderId(subject))
                .query(UUID.class)
                .list());
    }

    private TimelineEntry entry(ResultSet rs, int row) throws SQLException {
        return new TimelineEntry(rs.getLong("id"), rs.getString("event_type"),
                rs.getString("from_status"), rs.getString("to_status"),
                rs.getObject("actor_id", UUID.class), rs.getString("actor_name"),
                json.readValue(rs.getString("payload"), DETAILS),
                rs.getTimestamp("occurred_at").toInstant());
    }

    private static CommentView comment(ResultSet rs, int row) throws SQLException {
        return new CommentView(rs.getObject("id", UUID.class),
                rs.getObject("author_id", UUID.class), rs.getString("author_name"),
                rs.getString("body"), rs.getTimestamp("created_at").toInstant());
    }

    private static UUID reportId(Subject subject) {
        return subject.type() == Subject.Type.REPORT ? subject.id() : null;
    }

    private static UUID workOrderId(Subject subject) {
        return subject.type() == Subject.Type.WORK_ORDER ? subject.id() : null;
    }
}
