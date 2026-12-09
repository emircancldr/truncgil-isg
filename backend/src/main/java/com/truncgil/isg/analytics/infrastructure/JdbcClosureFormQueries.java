package com.truncgil.isg.analytics.infrastructure;

import static com.truncgil.isg.analytics.infrastructure.AnalyticsSql.instant;

import com.truncgil.isg.analytics.application.ClosureForm.Header;
import com.truncgil.isg.analytics.application.ClosureFormQueries;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

/** Closure form data: the work order with names, its photos and its timeline. */
@Component
class JdbcClosureFormQueries implements ClosureFormQueries {

    private static final String HEADER = """
            SELECT w.id, w.wo_no, w.title, w.description, w.status, w.priority, w.unit_id,
                   un.name AS unit, a.full_name AS assignee, c.name AS category,
                   l.name AS location, e.name AS equipment, w.interim_measure,
                   w.resolution_note, w.created_at, op.full_name AS opened_by,
                   w.response_due_at, w.started_at, w.resolution_due_at, w.resolved_at,
                   w.closed_at, cl.full_name AS closed_by, w.reopen_count,
                   (SELECT coalesce(sum(EXTRACT(EPOCH FROM coalesce(h.ended_at,
                                CAST(:now AS timestamptz)) - h.started_at)) / 60, 0)
                    FROM work_order_hold h WHERE h.work_order_id = w.id) AS hold_minutes,
                   (SELECT string_agg(r.report_no, ', ' ORDER BY k.linked_at)
                    FROM work_order_report k
                    JOIN hazard_report r ON r.id = k.report_id
                    WHERE k.work_order_id = w.id AND k.unlinked_at IS NULL) AS report_nos
            FROM work_order w
            JOIN unit un ON un.id = w.unit_id
            LEFT JOIN app_user a ON a.id = w.assignee_id
            LEFT JOIN app_user op ON op.id = w.created_by
            LEFT JOIN app_user cl ON cl.id = w.closed_by
            LEFT JOIN category c ON c.id = w.category_id
            LEFT JOIN location l ON l.id = w.location_id
            LEFT JOIN equipment e ON e.id = w.equipment_id
            WHERE w.id = :id""";

    private static final String PHOTOS = """
            SELECT a.id, a.purpose, a.created_at
            FROM attachment a
            WHERE a.status = 'LINKED' AND a.thumbnail_key IS NOT NULL
              AND ((a.purpose = 'EVIDENCE' AND a.work_order_id = :id)
                   OR (a.purpose = 'REPORT' AND a.report_id IN (
                           SELECT k.report_id FROM work_order_report k
                           WHERE k.work_order_id = :id AND k.unlinked_at IS NULL)))
            ORDER BY a.created_at, a.id""";

    private static final String TIMELINE = """
            SELECT t.occurred_at, t.event_type, u.full_name AS actor, t.payload::text AS payload
            FROM timeline_event t
            LEFT JOIN app_user u ON u.id = t.actor_id
            WHERE t.work_order_id = :id
            ORDER BY t.occurred_at, t.id
            LIMIT :limit""";

    private static final TypeReference<Map<String, String>> DETAILS = new TypeReference<>() { };

    private final JdbcClient jdbc;
    private final JsonMapper json;

    JdbcClosureFormQueries(JdbcClient jdbc, JsonMapper json) {
        this.jdbc = jdbc;
        this.json = json;
    }

    @Override
    public Optional<Header> header(UUID workOrderId, Instant now) {
        return jdbc.sql(HEADER).param("id", workOrderId)
                .param("now", AnalyticsSql.timestamp(now))
                .query(JdbcClosureFormQueries::header).optional();
    }

    @Override
    public List<PhotoRef> photos(UUID workOrderId) {
        return jdbc.sql(PHOTOS).param("id", workOrderId)
                .query((rs, n) -> new PhotoRef(rs.getObject("id", UUID.class),
                        "EVIDENCE".equals(rs.getString("purpose")),
                        instant(rs.getTimestamp("created_at")))).list();
    }

    @Override
    public List<TimelineRow> timeline(UUID workOrderId, int limit) {
        return jdbc.sql(TIMELINE).param("id", workOrderId).param("limit", limit)
                .query((rs, n) -> new TimelineRow(instant(rs.getTimestamp("occurred_at")),
                        rs.getString("event_type"), rs.getString("actor"),
                        json.readValue(rs.getString("payload"), DETAILS))).list();
    }

    private static Header header(ResultSet rs, int rowNum) throws SQLException {
        return new Header(rs.getObject("id", UUID.class), rs.getString("wo_no"),
                rs.getString("title"), rs.getString("description"), rs.getString("status"),
                rs.getString("priority"), rs.getObject("unit_id", UUID.class),
                rs.getString("unit"), rs.getString("assignee"), rs.getString("category"),
                rs.getString("location"), rs.getString("equipment"), rs.getString("report_nos"),
                rs.getString("interim_measure"), rs.getString("resolution_note"),
                instant(rs.getTimestamp("created_at")), rs.getString("opened_by"),
                instant(rs.getTimestamp("response_due_at")),
                instant(rs.getTimestamp("started_at")),
                instant(rs.getTimestamp("resolution_due_at")),
                instant(rs.getTimestamp("resolved_at")), instant(rs.getTimestamp("closed_at")),
                rs.getString("closed_by"), Math.round(rs.getDouble("hold_minutes")),
                rs.getInt("reopen_count"));
    }
}
