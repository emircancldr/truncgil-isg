package com.truncgil.isg.analytics.infrastructure;

import com.truncgil.isg.analytics.application.AnalyticsScope;
import com.truncgil.isg.analytics.domain.Period;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

/**
 * Fixed SQL fragments shared by the analytics queries. The scope fragment keeps a work order
 * ({@code w}) when the caller sees all work or it belongs to one of their units, and applies the
 * optional unit filter. Analytics reads the tables of the report, work order and organization
 * modules directly: it only reads, and aggregates across modules cannot be built from their
 * per-record APIs without many round trips (docs/erd/analytics.md).
 */
final class AnalyticsSql {

    static final String WORK_ORDER_SCOPE = """
            (CAST(:all AS boolean) OR w.unit_id = ANY(CAST(:units AS uuid[])))
            AND (CAST(:unitId AS uuid) IS NULL OR w.unit_id = CAST(:unitId AS uuid))""";

    /** A report ({@code r}) in scope: everything for global viewers, else via its work order. */
    static final String REPORT_SCOPE = """
            ((CAST(:all AS boolean) AND CAST(:unitId AS uuid) IS NULL)
             OR EXISTS (SELECT 1
                        FROM work_order_report l
                        JOIN work_order w ON w.id = l.work_order_id
                        WHERE l.report_id = r.id AND l.unlinked_at IS NULL
                          AND\s""" + WORK_ORDER_SCOPE + "))";

    static final String OPEN = "w.status NOT IN ('CLOSED', 'CANCELLED')";

    /** Same rule as the work order list: not started or not resolved in time. */
    static final String OVERDUE = OPEN + """
             AND ((w.started_at IS NULL AND w.response_due_at < CAST(:now AS timestamptz))
                  OR (w.resolved_at IS NULL AND w.resolution_due_at < CAST(:now AS timestamptz)))""";

    private AnalyticsSql() {
    }

    static Map<String, Object> params(AnalyticsScope scope) {
        Map<String, Object> params = new HashMap<>();
        params.put("all", scope.all());
        params.put("units", scope.unitArray());
        params.put("unitId", scope.unitId());
        return params;
    }

    static Map<String, Object> params(AnalyticsScope scope, Period period) {
        Map<String, Object> params = params(scope);
        params.put("from", timestamp(period.from()));
        params.put("to", timestamp(period.to()));
        return params;
    }

    static Timestamp timestamp(Instant instant) {
        return instant == null ? null : Timestamp.from(instant);
    }

    static Instant instant(Timestamp timestamp) {
        return timestamp == null ? null : timestamp.toInstant();
    }
}
