package com.truncgil.isg.sla.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.truncgil.isg.sla.application.EscalationJob;
import com.truncgil.isg.testsupport.IntegrationTest;
import com.truncgil.isg.testsupport.WorkflowTestSupport;
import com.truncgil.isg.user.domain.AppUser;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

@IntegrationTest
class SlaPolicyAdminIntegrationTest extends WorkflowTestSupport {

    private static final String PATH = "/api/v1/admin/sla-policies";

    @Autowired private JdbcClient jdbc;
    @Autowired private EscalationJob job;

    private AppUser admin;

    @BeforeEach
    void setUp() {
        createCast();
        admin = createUser("EMPLOYEE", "SYSTEM_ADMIN");
    }

    /** The policies are shared by every test, so the starting values come back. */
    @AfterEach
    void restore() {
        jdbc.sql("""
                UPDATE sla_policy p SET response_minutes = v.response,
                                        resolution_minutes = v.resolution
                FROM (VALUES ('P1', 60, 480), ('P2', 240, 2880), ('P3', 1440, 10080),
                             ('P4', 4320, 43200)) AS v (priority, response, resolution)
                WHERE p.priority = v.priority""").update();
    }

    @Test
    void administratorsChangeTheTimesOfAPriority() throws Exception {
        String id = id("P4");
        int version = version("P4");

        change(id, version, 2880, 1440)
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("RESOLUTION_BEFORE_RESPONSE"));
        change(id, version, 0, 1440).andExpect(status().isBadRequest());
        change(id, version, 2880, 20160)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.responseMinutes").value(2880))
                .andExpect(jsonPath("$.version").value(version + 1));
        change(id, version, 60, 120).andExpect(status().isConflict());

        mvc.perform(get("/api/v1/sla-policies").with(as(specialist)))
                .andExpect(jsonPath("$[3].resolutionMinutes").value(20160));
        mvc.perform(get("/api/v1/admin/audit-logs").with(as(admin))
                        .param("entityType", "SLA_POLICY").param("entityId", id))
                .andExpect(jsonPath("$.items[0].action").value("SLA_POLICY_CHANGED"))
                .andExpect(jsonPath("$.items[0].before.responseMinutes").value(4320))
                .andExpect(jsonPath("$.items[0].after.responseMinutes").value(2880));
    }

    @Test
    void onlySettingsAdministratorsSeeThem() throws Exception {
        mvc.perform(get(PATH).with(as(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].priority").value("P1"));
        mvc.perform(get(PATH).with(as(specialist))).andExpect(status().isForbidden());
    }

    @Test
    void openWorkIsStillWarnedInTimeAfterThePoliciesGetShorter() throws Exception {
        UUID wo = UUID.fromString(workOrderFrom(reviewedReport()));
        Instant opened = Instant.now();
        jdbc.sql("""
                UPDATE work_order SET created_at = :opened, response_due_at = :due,
                                      resolution_due_at = :due
                WHERE id = :id""")
                .param("opened", Timestamp.from(opened))
                .param("due", Timestamp.from(opened.plus(Duration.ofDays(8)))).param("id", wo)
                .update();
        jdbc.sql("UPDATE sla_policy SET response_minutes = 60").update();

        job.scan(opened.plus(Duration.ofDays(6)).plusSeconds(60));

        assertThat(jdbc.sql("SELECT type FROM sla_event WHERE work_order_id = :id")
                .param("id", wo).query(String.class).list()).contains("RESPONSE_WARNING");
    }

    private ResultActions change(String id, int version, int response, int resolution)
            throws Exception {
        return mvc.perform(MockMvcRequestBuilders.put(PATH + "/" + id).with(as(admin))
                .header(HttpHeaders.IF_MATCH, "\"" + version + "\"")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"responseMinutes\":%d,\"resolutionMinutes\":%d}"
                        .formatted(response, resolution)));
    }

    private String id(String priority) {
        return jdbc.sql("SELECT id FROM sla_policy WHERE priority = :p").param("p", priority)
                .query(UUID.class).single().toString();
    }

    private int version(String priority) {
        return jdbc.sql("SELECT version FROM sla_policy WHERE priority = :p").param("p", priority)
                .query(Integer.class).single();
    }
}
