package com.truncgil.isg.report.infrastructure;

import com.truncgil.isg.report.application.ReportFilter;
import com.truncgil.isg.report.application.ReportQueries;
import com.truncgil.isg.report.application.ReportViews.ReportSummary;
import com.truncgil.isg.report.domain.ReportSource;
import com.truncgil.isg.report.domain.ReportStatus;
import com.truncgil.isg.report.domain.ReportType;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/**
 * Report list in plain SQL, newest first unless {@code createdAt} is sorted ascending (the
 * triage queue lists the longest waiting first). The statement is fixed: a filter that is not set
 * is passed as null and switches its condition off; no status means every status. Full text
 * search uses the generated {@code search_vector} with the Turkish dictionary, and a location
 * filter covers the whole subtree through the ltree path. Location and reporter names are joined in for display.
 */
@Component
class JdbcReportQueries implements ReportQueries {

    private static final String WHERE = """
             WHERE r.status IN (:statuses)
               AND (CAST(:type AS varchar) IS NULL OR r.type = CAST(:type AS varchar))
               AND (CAST(:siteId AS uuid) IS NULL OR r.site_id = CAST(:siteId AS uuid))
               AND (CAST(:locationId AS uuid) IS NULL OR r.location_id IN (
                    SELECT d.id FROM location p JOIN location d ON d.path <@ p.path
                    WHERE p.id = CAST(:locationId AS uuid)))
               AND (CAST(:categoryId AS uuid) IS NULL
                    OR r.category_id = CAST(:categoryId AS uuid))
               AND (CAST(:from AS timestamptz) IS NULL
                    OR r.created_at >= CAST(:from AS timestamptz))
               AND (CAST(:to AS timestamptz) IS NULL OR r.created_at < CAST(:to AS timestamptz))
               AND (CAST(:q AS text) IS NULL
                    OR r.search_vector @@ websearch_to_tsquery('turkish', CAST(:q AS text)))
               AND (CAST(:reporterId AS uuid) IS NULL
                    OR r.reporter_id = CAST(:reporterId AS uuid))
            """;

    private static final String COUNT = "SELECT count(*) FROM hazard_report r" + WHERE;

    private static final String SELECT = """
            SELECT r.id, r.report_no, r.type, r.status, left(r.description, 140) AS excerpt,
                   r.site_id, r.location_id, l.name AS location_name, r.category_id,
                   r.reporter_id, u.full_name AS reporter_name, r.source, r.created_at,
                   (SELECT count(*) FROM attachment a WHERE a.report_id = r.id) AS attachments
            FROM hazard_report r
            JOIN app_user u ON u.id = r.reporter_id
            LEFT JOIN location l ON l.id = r.location_id
            """ + WHERE;

    private static final String NEWEST_FIRST = SELECT + """
            ORDER BY r.created_at DESC, r.id DESC
            LIMIT :limit OFFSET :offset""";

    private static final String OLDEST_FIRST = SELECT + """
            ORDER BY r.created_at ASC, r.id ASC
            LIMIT :limit OFFSET :offset""";

    private final JdbcClient jdbc;

    JdbcReportQueries(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Page<ReportSummary> search(ReportFilter filter, Pageable pageable) {
        Map<String, Object> params = params(filter);
        long total = jdbc.sql(COUNT).params(params).query(Long.class).single();
        params.put("limit", pageable.getPageSize());
        params.put("offset", pageable.getOffset());
        List<ReportSummary> rows = jdbc.sql(oldestFirst(pageable) ? OLDEST_FIRST : NEWEST_FIRST)
                .params(params)
                .query(JdbcReportQueries::row).list();
        return new PageImpl<>(rows, pageable, total);
    }

    private static Map<String, Object> params(ReportFilter f) {
        Map<String, Object> params = new HashMap<>();
        Set<ReportStatus> statuses = f.statuses().isEmpty()
                ? EnumSet.allOf(ReportStatus.class) : f.statuses();
        params.put("statuses", statuses.stream().map(Enum::name).toList());
        params.put("type", f.type() == null ? null : f.type().name());
        params.put("siteId", f.siteId());
        params.put("locationId", f.locationId());
        params.put("categoryId", f.categoryId());
        params.put("from", timestamp(f.from()));
        params.put("to", timestamp(f.to()));
        params.put("q", f.q() == null || f.q().isBlank() ? null : f.q().strip());
        params.put("reporterId", f.reporterId());
        return params;
    }

    private static boolean oldestFirst(Pageable pageable) {
        Sort.Order order = pageable.getSort().getOrderFor("createdAt");
        return order != null && order.isAscending();
    }

    private static Timestamp timestamp(Instant instant) {
        return instant == null ? null : Timestamp.from(instant);
    }

    private static ReportSummary row(ResultSet rs, int rowNum) throws SQLException {
        return new ReportSummary(rs.getObject("id", UUID.class), rs.getString("report_no"),
                ReportType.valueOf(rs.getString("type")),
                ReportStatus.valueOf(rs.getString("status")), rs.getString("excerpt"),
                rs.getObject("site_id", UUID.class), rs.getObject("location_id", UUID.class),
                rs.getString("location_name"), rs.getObject("category_id", UUID.class),
                rs.getObject("reporter_id", UUID.class), rs.getString("reporter_name"),
                ReportSource.valueOf(rs.getString("source")), rs.getInt("attachments"),
                rs.getTimestamp("created_at").toInstant());
    }
}
