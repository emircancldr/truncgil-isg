package com.truncgil.isg.analytics.infrastructure;

import static com.truncgil.isg.analytics.infrastructure.AnalyticsSql.OPEN;
import static com.truncgil.isg.analytics.infrastructure.AnalyticsSql.OVERDUE;
import static com.truncgil.isg.analytics.infrastructure.AnalyticsSql.REPORT_SCOPE;
import static com.truncgil.isg.analytics.infrastructure.AnalyticsSql.WORK_ORDER_SCOPE;

import com.truncgil.isg.analytics.application.AnalyticsScope;
import com.truncgil.isg.analytics.application.MapQueries;
import com.truncgil.isg.analytics.application.MapViews.Feature;
import com.truncgil.isg.analytics.application.MapViews.HeatPoint;
import com.truncgil.isg.analytics.application.MapViews.WorkOrderPin;
import com.truncgil.isg.analytics.domain.Period;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/** Map layers with PostGIS; positions are WGS 84 longitude and latitude. */
@Component
class JdbcMapQueries implements MapQueries {

    private static final String WORK_ORDERS = """
            SELECT w.id, w.wo_no, w.title, w.status, w.priority, u.name AS unit_name,
                   w.resolution_due_at, ST_X(p.geom) AS lon, ST_Y(p.geom) AS lat,
                   (""" + OVERDUE + """
            ) AS overdue
            FROM work_order w
            JOIN unit u ON u.id = w.unit_id
            CROSS JOIN LATERAL (
                SELECT coalesce(
                    (SELECT r.position
                     FROM work_order_report l
                     JOIN hazard_report r ON r.id = l.report_id
                     WHERE l.work_order_id = w.id AND l.link_type = 'ORIGIN'
                     LIMIT 1),
                    (SELECT ST_PointOnSurface(lo.area) FROM location lo WHERE lo.id = w.location_id)
                ) AS geom) p
            WHERE p.geom IS NOT NULL
              AND ((CAST(:status AS varchar) IS NULL AND\s""" + OPEN + """
            ) OR w.status = CAST(:status AS varchar))
              AND (CAST(:priority AS varchar) IS NULL OR w.priority = CAST(:priority AS varchar))
              AND\s""" + WORK_ORDER_SCOPE + """

            ORDER BY w.priority, w.resolution_due_at, w.id
            LIMIT :limit""";

    private static final String HEATMAP = """
            SELECT ST_X(cell) AS lon, ST_Y(cell) AS lat, weight
            FROM (SELECT ST_SnapToGrid(r.position, 0.0001) AS cell, count(*) AS weight
                  FROM hazard_report r
                  WHERE r.status <> 'REJECTED'
                    AND r.created_at >= CAST(:from AS timestamptz)
                    AND r.created_at < CAST(:to AS timestamptz)
                    AND\s""" + REPORT_SCOPE + """

                  GROUP BY 1) cells
            ORDER BY weight DESC, lon, lat
            LIMIT :limit""";

    private final JdbcClient jdbc;

    JdbcMapQueries(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<Feature<WorkOrderPin>> workOrders(AnalyticsScope scope, String status,
            String priority, Instant now, int limit) {
        Map<String, Object> params = AnalyticsSql.params(scope);
        params.put("status", status);
        params.put("priority", priority);
        params.put("now", AnalyticsSql.timestamp(now));
        params.put("limit", limit);
        return jdbc.sql(WORK_ORDERS).params(params).query((rs, n) -> Feature.of(
                rs.getDouble("lon"), rs.getDouble("lat"), new WorkOrderPin(
                        rs.getObject("id", UUID.class), rs.getString("wo_no"),
                        rs.getString("title"), rs.getString("status"), rs.getString("priority"),
                        rs.getString("unit_name"), rs.getBoolean("overdue"),
                        AnalyticsSql.instant(rs.getTimestamp("resolution_due_at"))))).list();
    }

    @Override
    public List<Feature<HeatPoint>> heatmap(AnalyticsScope scope, Period period, int limit) {
        Map<String, Object> params = AnalyticsSql.params(scope, period);
        params.put("limit", limit);
        return jdbc.sql(HEATMAP).params(params).query((rs, n) -> Feature.of(rs.getDouble("lon"),
                rs.getDouble("lat"), new HeatPoint(rs.getLong("weight")))).list();
    }
}
