package com.truncgil.isg.analytics.infrastructure;

import static com.truncgil.isg.analytics.infrastructure.AnalyticsSql.OPEN;
import static com.truncgil.isg.analytics.infrastructure.AnalyticsSql.OVERDUE;
import static com.truncgil.isg.analytics.infrastructure.AnalyticsSql.REPORT_SCOPE;
import static com.truncgil.isg.analytics.infrastructure.AnalyticsSql.WORK_ORDER_SCOPE;

import com.truncgil.isg.analytics.application.AnalyticsScope;
import com.truncgil.isg.analytics.application.DashboardQueries;
import com.truncgil.isg.analytics.application.DashboardViews.Slice;
import com.truncgil.isg.analytics.application.DashboardViews.TrendPoint;
import com.truncgil.isg.analytics.application.Labels;
import com.truncgil.isg.analytics.domain.Period;
import com.truncgil.isg.analytics.domain.TrendInterval;
import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/** Dashboard aggregates; each figure is one SQL statement with conditional aggregates. */
@Component
class JdbcDashboardQueries implements DashboardQueries {


    private static final String TOTALS = """
            SELECT count(*) FILTER (WHERE\s""" + OPEN + """
            ) AS open,
                   count(*) FILTER (WHERE\s""" + OVERDUE + """
            ) AS overdue,
                   count(*) FILTER (WHERE w.created_at >= CAST(:from AS timestamptz)
                                      AND w.created_at < CAST(:to AS timestamptz)) AS opened,
                   count(*) FILTER (WHERE w.resolved_at >= CAST(:from AS timestamptz)
                                      AND w.resolved_at < CAST(:to AS timestamptz)) AS resolved,
                   count(*) FILTER (WHERE w.resolved_at >= CAST(:from AS timestamptz)
                                      AND w.resolved_at < CAST(:to AS timestamptz)
                                      AND w.resolved_at <= w.resolution_due_at) AS on_time,
                   count(*) FILTER (WHERE w.status = 'CLOSED'
                                      AND w.closed_at >= CAST(:from AS timestamptz)
                                      AND w.closed_at < CAST(:to AS timestamptz)) AS closed,
                   round(avg(EXTRACT(EPOCH FROM w.started_at - w.created_at) / 60)
                         FILTER (WHERE w.started_at >= CAST(:from AS timestamptz)
                                   AND w.started_at < CAST(:to AS timestamptz)), 1) AS response,
                   round(avg(EXTRACT(EPOCH FROM w.resolved_at - w.created_at) / 60)
                         FILTER (WHERE w.resolved_at >= CAST(:from AS timestamptz)
                                   AND w.resolved_at < CAST(:to AS timestamptz)), 1) AS resolution
            FROM work_order w
            WHERE\s""" + WORK_ORDER_SCOPE;

    private static final String DISTRIBUTIONS = """
            WITH scoped AS (
                SELECT w.unit_id, w.location_id, w.category_id, w.priority, w.status
                FROM work_order w
                WHERE w.created_at >= CAST(:from AS timestamptz)
                  AND w.created_at < CAST(:to AS timestamptz)
                  AND\s""" + WORK_ORDER_SCOPE + """
            ),
            slices AS (
                SELECT 'UNIT' AS dimension, CAST(u.id AS text) AS key, u.name AS label,
                       count(*) AS total
                FROM scoped s JOIN unit u ON u.id = s.unit_id GROUP BY u.id, u.name
                UNION ALL
                SELECT 'LOCATION', CAST(l.id AS text), l.name, count(*)
                FROM scoped s LEFT JOIN location l ON l.id = s.location_id GROUP BY l.id, l.name
                UNION ALL
                SELECT 'CATEGORY', CAST(c.id AS text), c.name, count(*)
                FROM scoped s LEFT JOIN category c ON c.id = s.category_id GROUP BY c.id, c.name
                UNION ALL
                SELECT 'PRIORITY', s.priority, s.priority, count(*) FROM scoped s GROUP BY s.priority
                UNION ALL
                SELECT 'STATUS', s.status, s.status, count(*) FROM scoped s GROUP BY s.status)
            SELECT dimension, key, label, total
            FROM (SELECT slices.*,
                         row_number() OVER (PARTITION BY dimension ORDER BY total DESC, label)
                             AS rank_no
                  FROM slices) ranked
            WHERE rank_no <= 20
            ORDER BY dimension, rank_no""";

    private static final String TREND = """
            WITH series AS (
                SELECT s AS bucket
                FROM generate_series(
                         date_trunc(:field, CAST(:from AS timestamptz), :zone),
                         CAST(:to AS timestamptz) - interval '1 microsecond',
                         CAST(:step AS interval), :zone) AS s),
            work AS (
                SELECT w.created_at, w.resolved_at, w.resolution_due_at, w.closed_at, w.status
                FROM work_order w
                WHERE\s""" + WORK_ORDER_SCOPE + """
            ),
            opened AS (
                SELECT date_trunc(:field, created_at, :zone) AS bucket, count(*) AS n
                FROM work
                WHERE created_at >= CAST(:from AS timestamptz)
                  AND created_at < CAST(:to AS timestamptz)
                GROUP BY 1),
            resolved AS (
                SELECT date_trunc(:field, resolved_at, :zone) AS bucket, count(*) AS n,
                       count(*) FILTER (WHERE resolved_at <= resolution_due_at) AS on_time
                FROM work
                WHERE resolved_at >= CAST(:from AS timestamptz)
                  AND resolved_at < CAST(:to AS timestamptz)
                GROUP BY 1),
            closed AS (
                SELECT date_trunc(:field, closed_at, :zone) AS bucket, count(*) AS n
                FROM work
                WHERE status = 'CLOSED' AND closed_at >= CAST(:from AS timestamptz)
                  AND closed_at < CAST(:to AS timestamptz)
                GROUP BY 1),
            reported AS (
                SELECT date_trunc(:field, r.created_at, :zone) AS bucket, count(*) AS n
                FROM hazard_report r
                WHERE r.created_at >= CAST(:from AS timestamptz)
                  AND r.created_at < CAST(:to AS timestamptz)
                  AND\s""" + REPORT_SCOPE + """

                GROUP BY 1)
            SELECT s.bucket, coalesce(p.n, 0) AS reported, coalesce(o.n, 0) AS opened,
                   coalesce(v.n, 0) AS resolved, coalesce(v.on_time, 0) AS on_time,
                   coalesce(c.n, 0) AS closed
            FROM series s
            LEFT JOIN reported p USING (bucket)
            LEFT JOIN opened o USING (bucket)
            LEFT JOIN resolved v USING (bucket)
            LEFT JOIN closed c USING (bucket)
            ORDER BY s.bucket""";

    private final JdbcClient jdbc;

    JdbcDashboardQueries(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Totals totals(AnalyticsScope scope, Period period, Instant now) {
        Map<String, Object> params = AnalyticsSql.params(scope, period);
        params.put("now", AnalyticsSql.timestamp(now));
        return jdbc.sql(TOTALS).params(params).query((rs, n) -> new Totals(rs.getLong("open"),
                rs.getLong("overdue"), rs.getLong("opened"), rs.getLong("resolved"),
                rs.getLong("on_time"), rs.getLong("closed"), number(rs, "response"),
                number(rs, "resolution"))).single();
    }

    @Override
    public Map<String, List<Slice>> distributions(AnalyticsScope scope, Period period) {
        return jdbc.sql(DISTRIBUTIONS).params(AnalyticsSql.params(scope, period))
                .query((rs, n) -> Map.entry(rs.getString("dimension"), slice(rs)))
                .list().stream()
                .collect(Collectors.groupingBy(Map.Entry::getKey, LinkedHashMap::new,
                        Collectors.mapping(Map.Entry::getValue, Collectors.toList())));
    }

    @Override
    public List<TrendPoint> trend(AnalyticsScope scope, Period period, TrendInterval interval,
            ZoneId zone) {
        Map<String, Object> params = AnalyticsSql.params(scope, period);
        params.put("field", interval.field());
        params.put("step", interval.step());
        params.put("zone", zone.getId());
        return jdbc.sql(TREND).params(params).query((rs, n) -> new TrendPoint(
                rs.getTimestamp("bucket").toInstant(), rs.getLong("reported"),
                rs.getLong("opened"), rs.getLong("resolved"), rs.getLong("on_time"),
                rs.getLong("closed"))).list();
    }

    private static Slice slice(ResultSet rs) throws SQLException {
        String dimension = rs.getString("dimension");
        String key = rs.getString("key");
        String label = switch (dimension) {
            case "PRIORITY" -> Labels.priority(key);
            case "STATUS" -> Labels.status(key);
            default -> rs.getString("label");
        };
        return new Slice(key, label, rs.getLong("total"));
    }

    private static Double number(ResultSet rs, String column) throws SQLException {
        BigDecimal value = rs.getBigDecimal(column);
        return value == null ? null : value.doubleValue();
    }
}
