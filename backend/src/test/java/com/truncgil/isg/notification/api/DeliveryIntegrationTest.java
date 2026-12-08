package com.truncgil.isg.notification.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.ResultActions;

/**
 * Device registration and the push queue. The test server has no APNs or FCM keys, so push
 * deliveries end as SKIPPED with the reason recorded and the workflow is not disturbed.
 */
@IntegrationTest
class DeliveryIntegrationTest extends WorkflowTestSupport {

    @Autowired private JdbcClient jdbc;
    @Autowired private DeliveryDispatcher dispatcher;

    @BeforeEach
    void setUp() {
        createCast();
    }

    @Test
    void registeringTheSameTokenAgainUpdatesTheDevice() throws Exception {
        String token = unique("apns").replace("-", "");
        String first = read(register(staff, "IOS", token, "1.0.0")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.platform").value("IOS"))
                .andExpect(jsonPath("$.pushToken").doesNotExist())
                .andReturn(), "$.id");

        register(staff, "IOS", token, "1.1.0")
                .andExpect(jsonPath("$.id").value(first))
                .andExpect(jsonPath("$.appVersion").value("1.1.0"));

        // A shared phone: the token moves to whoever signs in next.
        register(manager, "IOS", token, "1.1.0").andExpect(jsonPath("$.id").value(first));
        assertThat(jdbc.sql("SELECT user_id FROM user_device WHERE id = :id")
                .param("id", UUID.fromString(first)).query(UUID.class).single())
                .isEqualTo(manager.getId());
    }

    @Test
    void devicesAreValidatedAndOnlyTheirOwnerRemovesThem() throws Exception {
        register(staff, "IOS", "bad token/../x", null).andExpect(status().isBadRequest());
        register(staff, "PHONE", "abc", null).andExpect(status().isBadRequest());

        String id = read(register(staff, "ANDROID", unique("fcm") + ":APA91b", null)
                .andReturn(), "$.id");
        mvc.perform(delete("/api/v1/me/devices/" + id).with(as(manager)))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/v1/me/devices/" + id).with(as(staff)))
                .andExpect(status().isNoContent());
        mvc.perform(delete("/api/v1/me/devices/" + id).with(as(staff)))
                .andExpect(status().isNotFound());
    }

    @Test
    void pushIsQueuedForPushTypesAndSkippedWithoutProviderKeys() throws Exception {
        UUID device = UUID.fromString(read(register(staff, "IOS",
                unique("apns").replace("-", ""), "1.0.0").andReturn(), "$.id"));
        String wo = workOrderFrom(reviewedReport());

        workOrderCommand(manager, wo, "assign", "{\"assigneeId\":\"%s\"}".formatted(staff.getId()));
        await().atMost(Duration.ofSeconds(10)).until(() -> !deliveries(device).isEmpty());

        await().atMost(Duration.ofSeconds(20)).untilAsserted(() -> {
            dispatcher.dispatch(Instant.now());
            assertThat(deliveries(device)).singleElement().satisfies(row -> assertThat(row)
                    .containsEntry("type", "WORK_ORDER_ASSIGNED")
                    .containsEntry("channel", "PUSH")
                    .containsEntry("status", "SKIPPED")
                    .containsEntry("last_error", "Push for IOS is not configured."));
        });

        // Comments are shown in the app only.
        mvc.perform(post("/api/v1/work-orders/" + wo + "/comments").with(as(manager))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"body\":\"Acil\"}"))
                .andExpect(status().isCreated());
        await().atMost(Duration.ofSeconds(10)).until(() -> jdbc.sql("""
                        SELECT count(*) FROM notification
                        WHERE recipient_id = :staff AND type = 'COMMENT_ADDED'""")
                .param("staff", staff.getId()).query(Long.class).single() == 1);
        assertThat(deliveries(device)).hasSize(1);
    }

    private ResultActions register(AppUser user, String platform, String token,
            String appVersion) throws Exception {
        String version = appVersion == null ? "null" : "\"" + appVersion + "\"";
        return mvc.perform(post("/api/v1/me/devices").with(as(user))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"platform":"%s","pushToken":"%s","appVersion":%s}"""
                        .formatted(platform, token, version)));
    }

    private List<Map<String, Object>> deliveries(UUID device) {
        return jdbc.sql("""
                        SELECT n.type, d.channel, d.status, d.last_error
                        FROM notification_delivery d
                        JOIN notification n ON n.id = d.notification_id
                        WHERE d.device_id = :device""")
                .param("device", device)
                .query()
                .listOfRows();
    }
}
