package com.truncgil.isg.demo.infrastructure;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.truncgil.isg.testsupport.ApiTestSupport;
import com.truncgil.isg.testsupport.DemoProfileTest;
import com.truncgil.isg.testsupport.PdfText;
import com.truncgil.isg.user.domain.AppUser;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;

/** The demo plant of daily plan day 10: 9 units, 40 users and 150 reports, loaded once. */
@DemoProfileTest
class DemoDataIntegrationTest extends ApiTestSupport {

    @Autowired private JdbcClient jdbc;
    @Autowired private DemoDataLoader loader;

    @Test
    void theCampusIsLoadedOnce() throws Exception {
        loader.run(null);

        assertThat(count("SELECT count(*) FROM site WHERE code = 'DEMO'")).isEqualTo(1);
        assertThat(count("""
                SELECT count(*) FROM location l JOIN site s ON s.id = l.site_id
                WHERE s.code = 'DEMO' AND l.qr_code IS NOT NULL""")).isEqualTo(46);
        assertThat(count("""
                SELECT count(*) FROM unit_member m JOIN unit u ON u.id = m.unit_id
                WHERE m.member_role = 'MANAGER'""")).isEqualTo(9);
        assertThat(count("SELECT count(*) FROM app_user WHERE email LIKE '%@ornek-fabrika.test'"))
                .isEqualTo(40);
        assertThat(count("""
                SELECT count(*) FROM hazard_report r JOIN site s ON s.id = r.site_id
                WHERE s.code = 'DEMO'""")).isEqualTo(150);
        assertThat(count("SELECT count(*) FROM work_order")).isGreaterThan(100);
        Map<String, Long> statuses = jdbc.sql(
                        "SELECT status, count(*) AS n FROM work_order GROUP BY status")
                .query((rs, n) -> Map.entry(rs.getString(1), rs.getLong(2))).list().stream()
                .collect(Collectors.toMap(Map.Entry::getKey, Map.Entry::getValue));
        assertThat(statuses).containsKeys("OPEN", "ASSIGNED", "IN_PROGRESS", "ON_HOLD",
                "RESOLVED", "CLOSED", "CANCELLED");
    }

    /** The first administrator is only created on an empty user table, so it must come first. */
    @Test
    void theFirstAdministratorIsCreatedBeforeTheDemoUsers() {
        assertThat(count("""
                SELECT count(*) FROM app_user u
                JOIN user_role ur ON ur.user_id = u.id
                JOIN role r ON r.id = ur.role_id AND r.code = 'SYSTEM_ADMIN'
                WHERE u.employee_no = 'admin'""")).isEqualTo(1);
    }

    @Test
    void reportsLieOnTheCampusInsideTheirBuilding() {
        assertThat(count("""
                SELECT count(*) FROM location l JOIN site s ON s.id = l.site_id
                WHERE s.code = 'DEMO' AND l.area IS NOT NULL
                  AND ST_Within(l.area, s.boundary) AND ST_IsValid(l.area)""")).isEqualTo(39);
        assertThat(count("""
                SELECT count(*) FROM hazard_report r
                JOIN site s ON s.id = r.site_id AND s.code = 'DEMO'
                JOIN location l ON l.id = r.location_id
                LEFT JOIN location p ON p.id = l.parent_id
                WHERE NOT ST_Within(r.position, s.boundary)
                   OR NOT ST_Intersects(r.position, coalesce(l.area, p.area))""")).isZero();
    }

    @Test
    void timesKeepTheirOrderAndNumbersContinue() {
        assertThat(count("""
                SELECT count(*) FROM work_order
                WHERE greatest(created_at, started_at, resolved_at, closed_at) > now()
                   OR started_at < created_at OR resolved_at < started_at
                   OR closed_at < resolved_at""")).isZero();
        assertThat(count("""
                SELECT count(*) FROM work_order w
                WHERE NOT EXISTS (SELECT 1 FROM timeline_event t
                                  WHERE t.work_order_id = w.id
                                    AND t.event_type = 'WORK_ORDER_CREATE')""")).isZero();
        assertThat(count("""
                SELECT count(*) FROM document_counter c
                WHERE c.last_value < (SELECT max(CAST(split_part(report_no, '-', 3) AS int))
                                      FROM hazard_report
                                      WHERE split_part(report_no, '-', 2) = CAST(c.year AS text))
                  AND c.kind = 'BLD'""")).isZero();
    }

    @Test
    void demoUsersSignInAndSeeTheDashboard() throws Exception {
        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"login\":\"isg1\",\"password\":\"%s\"}"
                                .formatted(DemoProfileTest.PASSWORD)))
                .andExpect(status().isOk());
        AppUser specialist = users.findByEmployeeNo("isg1").orElseThrow();
        mvc.perform(get("/api/v1/dashboard/summary").with(as(specialist)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.distributions.byUnit.length()").value(9));
        UUID closed = jdbc.sql("""
                        SELECT id FROM work_order WHERE status = 'CLOSED'
                        ORDER BY closed_at DESC LIMIT 1""")
                .query(UUID.class).single();
        byte[] pdf = mvc.perform(get("/api/v1/work-orders/" + closed + "/closure-form.pdf")
                        .with(as(specialist)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray();
        assertThat(PdfText.text(pdf)).contains("Doğrulandı ve kapatıldı", "Fotoğraf yok.");
    }

    private long count(String sql) {
        return jdbc.sql(sql).query(Long.class).single();
    }
}
