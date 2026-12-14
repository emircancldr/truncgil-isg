package com.truncgil.isg.settings.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.hamcrest.Matchers.hasItems;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.truncgil.isg.notification.application.DeliveryDispatcher;
import com.truncgil.isg.testsupport.IntegrationTest;
import com.truncgil.isg.testsupport.WorkflowTestSupport;
import com.truncgil.isg.user.domain.AppUser;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

/** System settings under /admin/settings and the switches the notification module reads. */
@IntegrationTest
class SettingsIntegrationTest extends WorkflowTestSupport {

    private static final String RETENTION = "/api/v1/admin/settings/privacy.retention-days";

    @Autowired private JdbcClient jdbc;
    @Autowired private DeliveryDispatcher dispatcher;

    private AppUser admin;

    @BeforeEach
    void setUp() {
        createCast();
        admin = createUser("EMPLOYEE", "SYSTEM_ADMIN");
    }

    /** The database is shared by all tests: put the defaults back. */
    @AfterEach
    void restoreDefaults() {
        jdbc.sql("""
                UPDATE system_setting SET value = CASE key
                    WHEN 'notification.push.enabled' THEN 'true'::jsonb
                    WHEN 'notification.email.enabled' THEN 'false'::jsonb
                    WHEN 'company.name' THEN '""'::jsonb
                    WHEN 'ai.mode' THEN '"OFF"'::jsonb
                    ELSE '1825'::jsonb END""").update();
    }

    @Test
    void administratorsListAndChangeSettingsWithTheirEtag() throws Exception {
        mvc.perform(get("/api/v1/admin/settings").with(as(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].key").value(hasItems("notification.push.enabled",
                        "notification.email.enabled", "privacy.retention-days")));
        String etag = mvc.perform(get(RETENTION).with(as(admin)))
                .andExpect(jsonPath("$.kind").value("INTEGER"))
                .andReturn().getResponse().getHeader(HttpHeaders.ETAG);

        change(RETENTION, null, "365").andExpect(status().isPreconditionRequired());
        change(RETENTION, etag, "\"bir yıl\"").andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("INVALID_SETTING_VALUE"));
        change(RETENTION, etag, "5").andExpect(status().isUnprocessableContent());
        change(RETENTION, etag, "365")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.value").value(365))
                .andExpect(jsonPath("$.updatedBy").value(admin.getId().toString()))
                .andExpect(header().string(HttpHeaders.ETAG, "\"" + (version(etag) + 1) + "\""));
        change(RETENTION, etag, "400").andExpect(status().isConflict());

        mvc.perform(get("/api/v1/admin/audit-logs").with(as(admin))
                        .param("entityType", "SYSTEM_SETTING")
                        .param("entityId", "privacy.retention-days"))
                .andExpect(jsonPath("$.items[0].action").value("SETTING_CHANGED"))
                .andExpect(jsonPath("$.items[0].before.value").value(1825))
                .andExpect(jsonPath("$.items[0].after.value").value(365));
    }

    @Test
    void unknownKeysAndOtherUsersAreRefused() throws Exception {
        mvc.perform(get("/api/v1/admin/settings/no.such.key").with(as(admin)))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/v1/admin/settings").with(as(specialist)))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/admin/settings").with(as(createUser("EMPLOYEE", "EXECUTIVE"))))
                .andExpect(status().isForbidden());
    }

    @Test
    void notificationChannelsFollowTheSwitches() throws Exception {
        mvc.perform(post("/api/v1/me/devices").with(as(reporter))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"platform\":\"ANDROID\",\"pushToken\":\"%s\"}"
                                .formatted(unique("fcm"))))
                .andExpect(status().isCreated());
        set("notification.push.enabled", "false");
        set("notification.email.enabled", "true");

        String report = reviewedReport();
        command(specialist, "/api/v1/reports/" + report + "/reject",
                etag(get("/api/v1/reports/" + report), specialist), "{\"reason\":\"Kapsam dışı\"}")
                .andExpect(status().isOk());
        await().atMost(Duration.ofSeconds(10)).until(() -> !deliveries(report).isEmpty());

        await().atMost(Duration.ofSeconds(20)).untilAsserted(() -> {
            dispatcher.dispatch(Instant.now());
            assertThat(deliveries(report)).singleElement()
                .satisfies(row -> assertThat(row).containsEntry("channel", "EMAIL")
                        .containsEntry("status", "SKIPPED")
                        .containsEntry("last_error", "E-mail is not configured."));
        });
    }

    private void set(String key, String value) throws Exception {
        String path = "/api/v1/admin/settings/" + key;
        String etag = mvc.perform(get(path).with(as(admin)))
                .andReturn().getResponse().getHeader(HttpHeaders.ETAG);
        change(path, etag, value).andExpect(status().isOk());
    }

    private ResultActions change(String path, String etag, String value) throws Exception {
        var request = MockMvcRequestBuilders.put(path).with(as(admin)).contentType(MediaType.APPLICATION_JSON)
                .content("{\"value\":" + value + "}");
        if (etag != null) {
            request.header(HttpHeaders.IF_MATCH, etag);
        }
        return mvc.perform(request);
    }

    private List<Map<String, Object>> deliveries(String reportId) {
        return jdbc.sql("""
                        SELECT d.channel, d.status, d.last_error
                        FROM notification_delivery d
                        JOIN notification n ON n.id = d.notification_id
                        WHERE n.report_id = CAST(:report AS uuid)
                          AND n.type = 'REPORT_REJECTED'""")
                .param("report", reportId)
                .query()
                .listOfRows();
    }

    private static int version(String etag) {
        return Integer.parseInt(etag.replace("\"", ""));
    }
}
