package com.truncgil.isg.audit.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.truncgil.isg.testsupport.IntegrationTest;
import com.truncgil.isg.testsupport.WorkflowTestSupport;
import com.truncgil.isg.user.domain.AppUser;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

/**
 * UAT-07 and the audit log of implementation plan section 13.2: refused access to someone
 * else's records, administrative changes with before and after, and an append-only table.
 */
@IntegrationTest
class AuditIntegrationTest extends WorkflowTestSupport {

    @Autowired private JdbcClient jdbc;

    private AppUser admin;

    @BeforeEach
    void setUp() {
        createCast();
        admin = createUser("EMPLOYEE", "SYSTEM_ADMIN");
    }

    @Test
    void anotherEmployeesReportAnswers404AndTheAttemptIsLogged() throws Exception {
        String report = reviewedReport();
        AppUser other = createUser("EMPLOYEE");

        mvc.perform(get("/api/v1/reports/" + report).with(as(other))
                        .header(HttpHeaders.USER_AGENT, "IsgMobile/1.0"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));
        mvc.perform(get("/api/v1/reports/" + report + "/timeline").with(as(other)))
                .andExpect(status().isNotFound());

        mvc.perform(get("/api/v1/admin/audit-logs").with(as(admin))
                        .param("entityType", "REPORT").param("entityId", report))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(2))
                .andExpect(jsonPath("$.items[1].action").value("ACCESS_DENIED"))
                .andExpect(jsonPath("$.items[1].actorId").value(other.getId().toString()))
                .andExpect(jsonPath("$.items[1].entityName").value(startsWith("BLD-")))
                .andExpect(jsonPath("$.items[1].ipAddress").value("127.0.0.1"))
                .andExpect(jsonPath("$.items[1].userAgent").value("IsgMobile/1.0"));
    }

    @Test
    void missingRecordsAndOwnRecordsAreNotLogged() throws Exception {
        String report = reviewedReport();
        UUID missing = UUID.randomUUID();

        mvc.perform(get("/api/v1/reports/" + missing).with(as(reporter)))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/v1/reports/" + report).with(as(reporter)))
                .andExpect(status().isOk());

        assertThat(entries("REPORT", missing.toString())).isEmpty();
        assertThat(entries("REPORT", report)).isEmpty();
    }

    @Test
    void workOrdersOutsideTheUnitAreLoggedToo() throws Exception {
        String wo = workOrderFrom(reviewedReport());
        AppUser outsider = member(createUnit(), com.truncgil.isg.user.domain.MemberRole.MANAGER);

        mvc.perform(get("/api/v1/work-orders/" + wo).with(as(outsider)))
                .andExpect(status().isNotFound());

        assertThat(entries("WORK_ORDER", wo)).singleElement()
                .satisfies(row -> assertThat(row).containsEntry("action", "ACCESS_DENIED")
                        .containsEntry("actor_id", outsider.getId()));
    }

    @Test
    void userChangesAreLoggedWithBeforeAndAfterButNoSecrets() throws Exception {
        String etag = mvc.perform(get("/api/v1/admin/users/" + staff.getId()).with(as(admin)))
                .andExpect(status().isOk()).andReturn().getResponse().getHeader(HttpHeaders.ETAG);
        mvc.perform(MockMvcRequestBuilders.put("/api/v1/admin/users/" + staff.getId()).with(as(admin))
                        .header(HttpHeaders.IF_MATCH, etag)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Yeni Ad\",\"jobTitle\":\"Teknisyen\"}"))
                .andExpect(status().isOk());
        mvc.perform(MockMvcRequestBuilders.put("/api/v1/admin/users/" + staff.getId() + "/roles").with(as(admin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"roles\":[\"EXECUTIVE\"]}"))
                .andExpect(status().isOk());

        MvcResult log = mvc.perform(get("/api/v1/admin/audit-logs").with(as(admin))
                        .param("entityType", "USER").param("entityId", staff.getId().toString()))
                .andExpect(jsonPath("$.items[*].action").value(org.hamcrest.Matchers.contains(
                        "USER_ROLES_CHANGED", "USER_UPDATED", "PERSONAL_DATA_VIEWED")))
                .andExpect(jsonPath("$.items[2].entityName").value("Yeni Ad"))
                .andExpect(jsonPath("$.items[0].after.roles").value(
                        org.hamcrest.Matchers.hasItem("EXECUTIVE")))
                .andExpect(jsonPath("$.items[1].before.fullName").value("Test Kullanıcı"))
                .andExpect(jsonPath("$.items[1].after.fullName").value("Yeni Ad"))
                .andExpect(jsonPath("$.items[1].actorId").value(admin.getId().toString()))
                .andReturn();
        assertThat(log.getResponse().getContentAsString())
                .doesNotContainIgnoringCase("password\":\"").doesNotContain("$2a$");
    }

    @Test
    void theAuditLogIsAppendOnly() throws Exception {
        String report = reviewedReport();
        mvc.perform(get("/api/v1/reports/" + report).with(as(createUser("EMPLOYEE"))));

        assertThatThrownBy(() -> jdbc.sql("UPDATE audit_log SET action = 'X' WHERE entity_id = :id")
                .param("id", report).update())
                .isInstanceOf(DataAccessException.class)
                .hasStackTraceContaining("audit_log is append only");
        assertThatThrownBy(() -> jdbc.sql("DELETE FROM audit_log WHERE entity_id = :id")
                .param("id", report).update())
                .isInstanceOf(DataAccessException.class);
        assertThat(entries("REPORT", report)).hasSize(1);
    }

    @Test
    void onlyAuditReadersSeeTheLogAndPagesFollowTheCursor() throws Exception {
        String report = reviewedReport();
        AppUser other = createUser("EMPLOYEE");
        for (int i = 0; i < 3; i++) {
            mvc.perform(get("/api/v1/reports/" + report).with(as(other)));
        }

        mvc.perform(get("/api/v1/admin/audit-logs").with(as(reporter)))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/admin/audit-logs").with(as(specialist)))
                .andExpect(status().isForbidden());

        MvcResult first = mvc.perform(get("/api/v1/admin/audit-logs").with(as(admin))
                        .param("actorId", other.getId().toString()).param("limit", "2"))
                .andExpect(jsonPath("$.items.length()").value(2))
                .andReturn();
        mvc.perform(get("/api/v1/admin/audit-logs").with(as(admin))
                        .param("actorId", other.getId().toString()).param("limit", "2")
                        .param("before", (String) read(first, "$.nextCursor")))
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.nextCursor").doesNotExist());
    }

    private List<Map<String, Object>> entries(String entityType, String entityId) {
        return jdbc.sql("""
                        SELECT action, actor_id FROM audit_log
                        WHERE entity_type = :type AND entity_id = :id ORDER BY id""")
                .param("type", entityType)
                .param("id", entityId)
                .query()
                .listOfRows();
    }
}
