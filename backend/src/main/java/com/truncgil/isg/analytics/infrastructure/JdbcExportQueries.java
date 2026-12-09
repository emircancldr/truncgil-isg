package com.truncgil.isg.analytics.infrastructure;

import static com.truncgil.isg.analytics.infrastructure.AnalyticsSql.OVERDUE;
import static com.truncgil.isg.analytics.infrastructure.AnalyticsSql.WORK_ORDER_SCOPE;
import static com.truncgil.isg.analytics.infrastructure.AnalyticsSql.instant;

import com.truncgil.isg.analytics.application.AnalyticsScope;
import com.truncgil.isg.analytics.application.ExportFilter;
import com.truncgil.isg.analytics.application.ExportQueries;
import com.truncgil.isg.analytics.application.ExportRow;
import com.truncgil.isg.analytics.application.Labels;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/** Export rows with the names of the unit, people, category, location and equipment. */
@Component
class JdbcExportQueries implements ExportQueries {

    private static final String ROWS = """
            SELECT w.wo_no, r.report_no, w.title, w.status, w.priority, un.name AS unit,
                   a.full_name AS assignee, c.name AS category, l.name AS location,
                   e.name AS equipment, w.created_at, w.response_due_at, w.resolution_due_at,
                   w.started_at, w.resolved_at, w.closed_at,
                   (""" + OVERDUE + """
            ) AS overdue
            FROM work_order w
            JOIN unit un ON un.id = w.unit_id
            LEFT JOIN app_user a ON a.id = w.assignee_id
            LEFT JOIN category c ON c.id = w.category_id
            LEFT JOIN location l ON l.id = w.location_id
            LEFT JOIN equipment e ON e.id = w.equipment_id
            LEFT JOIN work_order_report o ON o.work_order_id = w.id AND o.link_type = 'ORIGIN'
            LEFT JOIN hazard_report r ON r.id = o.report_id
            WHERE (CAST(:status AS varchar) IS NULL OR w.status = CAST(:status AS varchar))
              AND (CAST(:priority AS varchar) IS NULL OR w.priority = CAST(:priority AS varchar))
              AND (NOT CAST(:overdue AS boolean) OR (""" + OVERDUE + """
            ))
              AND (CAST(:from AS timestamptz) IS NULL OR w.created_at >= CAST(:from AS timestamptz))
              AND (CAST(:to AS timestamptz) IS NULL OR w.created_at < CAST(:to AS timestamptz))
              AND\s""" + WORK_ORDER_SCOPE + """

            ORDER BY w.created_at DESC, w.id
            LIMIT :limit""";

    private final JdbcClient jdbc;

    JdbcExportQueries(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<ExportRow> workOrders(AnalyticsScope scope, ExportFilter filter, Instant now,
            int limit) {
        Map<String, Object> params = AnalyticsSql.params(scope);
        params.put("status", filter.status());
        params.put("priority", filter.priority());
        params.put("overdue", filter.overdue());
        params.put("from", AnalyticsSql.timestamp(filter.from()));
        params.put("to", AnalyticsSql.timestamp(filter.to()));
        params.put("now", AnalyticsSql.timestamp(now));
        params.put("limit", limit);
        return jdbc.sql(ROWS).params(params).query(JdbcExportQueries::row).list();
    }

    private static ExportRow row(ResultSet rs, int rowNum) throws SQLException {
        return new ExportRow(rs.getString("wo_no"), rs.getString("report_no"),
                rs.getString("title"), Labels.status(rs.getString("status")),
                Labels.priority(rs.getString("priority")), rs.getString("unit"),
                rs.getString("assignee"), rs.getString("category"), rs.getString("location"),
                rs.getString("equipment"), instant(rs.getTimestamp("created_at")),
                instant(rs.getTimestamp("response_due_at")),
                instant(rs.getTimestamp("resolution_due_at")),
                instant(rs.getTimestamp("started_at")), instant(rs.getTimestamp("resolved_at")),
                instant(rs.getTimestamp("closed_at")), rs.getBoolean("overdue"));
    }
}
