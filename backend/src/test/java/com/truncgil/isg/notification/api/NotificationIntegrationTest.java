package com.truncgil.isg.notification.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.truncgil.isg.testsupport.IntegrationTest;
import com.truncgil.isg.testsupport.WorkflowTestSupport;
import com.truncgil.isg.user.domain.AppUser;
import com.truncgil.isg.user.domain.MemberRole;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

/**
 * Notification rules of implementation plan section 5.6, the notification center and the live
 * stream. Day 9 is done when an assigned staff member's SSE stream receives the assignment.
 */
@IntegrationTest
class NotificationIntegrationTest extends WorkflowTestSupport {

    private static final Duration WAIT = Duration.ofSeconds(10);

    @BeforeEach
    void setUp() {
        createCast();
    }

    @Test
    void assignedStaffHearsAboutTheWorkOnTheLiveStream() throws Exception {
        String wo = workOrderFrom(reviewedReport());
        MvcResult stream = mvc.perform(get("/api/v1/me/notifications/stream").with(as(staff))
                        .accept(MediaType.TEXT_EVENT_STREAM))
                .andExpect(request().asyncStarted())
                .andReturn();
        assertThat(body(stream)).contains("event:ready").contains("\"unreadCount\":0");

        workOrderCommand(manager, wo, "assign", "{\"assigneeId\":\"%s\"}".formatted(staff.getId()))
                .andExpect(status().isOk());

        await().atMost(WAIT).untilAsserted(() -> assertThat(body(stream))
                .contains("event:notification")
                .contains("\"type\":\"WORK_ORDER_ASSIGNED\"")
                .contains("\"workOrderId\":\"" + wo + "\""));
    }

    @Test
    void streamCatchesUpFromTheLastEventId() throws Exception {
        String wo = workOrderFrom(reviewedReport());
        workOrderCommand(manager, wo, "assign", "{\"assigneeId\":\"%s\"}".formatted(staff.getId()));
        awaitNotification(staff, "workOrderId", wo, "WORK_ORDER_ASSIGNED");

        MvcResult stream = mvc.perform(get("/api/v1/me/notifications/stream").with(as(staff))
                        .header("Last-Event-ID", "00000000-0000-7000-8000-000000000000"))
                .andExpect(request().asyncStarted())
                .andReturn();

        assertThat(body(stream)).contains("\"unreadCount\":1")
                .contains("\"type\":\"WORK_ORDER_ASSIGNED\"");
    }

    @Test
    void everyoneIsToldTheirPartAlongTheWorkOrderLifecycle() throws Exception {
        String report = reviewedReport();
        awaitNotification(specialist, "reportId", report, "REPORT_SUBMITTED");
        String wo = workOrderFrom(report);
        awaitNotification(manager, "workOrderId", wo, "WORK_ORDER_CREATED");

        workOrderCommand(manager, wo, "assign", "{\"assigneeId\":\"%s\"}".formatted(staff.getId()));
        workOrderCommand(staff, wo, "start", null);
        workOrderCommand(staff, wo, "resolve", """
                {"resolutionNote":"Kablo kanala alındı","attachmentIds":["%s"]}"""
                .formatted(evidencePhoto(staff)));
        awaitNotification(specialist, "workOrderId", wo, "WORK_ORDER_RESOLVED");

        workOrderCommand(specialist, wo, "reopen", "{\"reason\":\"Kapak takılmamış\"}");
        awaitNotification(staff, "workOrderId", wo, "WORK_ORDER_REOPENED");
        awaitNotification(manager, "workOrderId", wo, "WORK_ORDER_REOPENED");
        mvc.perform(get("/api/v1/me/notifications").with(as(staff)))
                .andExpect(jsonPath("$.items[0].body").value("Gerekçe: Kapak takılmamış"));

        workOrderCommand(staff, wo, "resolve", """
                {"resolutionNote":"Kapak takıldı","attachmentIds":["%s"]}"""
                .formatted(evidencePhoto(staff)));
        workOrderCommand(specialist, wo, "verify", null);
        awaitNotification(reporter, "reportId", report, "REPORT_CLOSED");
        assertThat(types(reporter)).doesNotContain("REPORT_SUBMITTED");
    }

    @Test
    void rejectedReportsAreExplainedToTheReporter() throws Exception {
        String report = reviewedReport();

        command(specialist, "/api/v1/reports/" + report + "/reject",
                etag(get("/api/v1/reports/" + report), specialist),
                "{\"reason\":\"Aynı konu BLD-1 ile bildirildi\"}")
                .andExpect(status().isOk());

        awaitNotification(reporter, "reportId", report, "REPORT_REJECTED");
        mvc.perform(get("/api/v1/me/notifications").with(as(reporter)))
                .andExpect(jsonPath("$.items[0].body")
                        .value("Gerekçe: Aynı konu BLD-1 ile bildirildi"));
    }

    @Test
    void returnedWorkGoesToOhsAndReroutedWorkToTheNewUnit() throws Exception {
        String wo = workOrderFrom(reviewedReport());
        var otherUnit = createUnit();
        AppUser otherManager = member(otherUnit, MemberRole.MANAGER);

        workOrderCommand(manager, wo, "return", "{\"reason\":\"Mekanik bakım işi\"}")
                .andExpect(status().isOk());
        awaitNotification(specialist, "workOrderId", wo, "WORK_ORDER_RETURNED");

        workOrderCommand(specialist, wo, "reroute", "{\"unitId\":\"%s\"}"
                .formatted(otherUnit.getId())).andExpect(status().isOk());
        awaitNotification(otherManager, "workOrderId", wo, "WORK_ORDER_REROUTED");
    }

    @Test
    void commentsReachTheOthersInvolvedButNotTheAuthor() throws Exception {
        String report = reviewedReport();
        String wo = workOrderFrom(report);
        workOrderCommand(manager, wo, "assign", "{\"assigneeId\":\"%s\"}".formatted(staff.getId()));

        mvc.perform(post("/api/v1/work-orders/" + wo + "/comments").with(as(staff))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"Malzeme bekleniyor\"}"))
                .andExpect(status().isCreated());
        awaitNotification(manager, "workOrderId", wo, "COMMENT_ADDED");
        awaitNotification(specialist, "workOrderId", wo, "COMMENT_ADDED");
        assertThat(types(staff)).doesNotContain("COMMENT_ADDED");

        mvc.perform(post("/api/v1/reports/" + report + "/comments").with(as(specialist))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"Fotoğraf net değil\"}"))
                .andExpect(status().isCreated());
        awaitNotification(reporter, "reportId", report, "COMMENT_ADDED");
    }

    @Test
    void notificationCenterCountsMarksReadAndPages() throws Exception {
        for (int i = 0; i < 3; i++) {
            mvc.perform(post("/api/v1/reports/" + reviewedReport() + "/comments")
                    .with(as(specialist)).contentType(MediaType.APPLICATION_JSON)
                    .content("{\"body\":\"Not " + i + "\"}"));
        }
        await().atMost(WAIT).untilAsserted(() ->
                mvc.perform(get("/api/v1/me/notifications/unread-count").with(as(reporter)))
                        .andExpect(jsonPath("$.count").value(3)));

        MvcResult first = mvc.perform(get("/api/v1/me/notifications").param("limit", "2")
                        .with(as(reporter)))
                .andExpect(jsonPath("$.items.length()").value(2))
                .andExpect(jsonPath("$.nextCursor").isNotEmpty())
                .andReturn();
        String newest = read(first, "$.items[0].id");
        mvc.perform(get("/api/v1/me/notifications").param("limit", "2")
                        .param("before", (String) read(first, "$.nextCursor")).with(as(reporter)))
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.nextCursor").doesNotExist());

        mvc.perform(post("/api/v1/me/notifications/" + newest + "/read").with(as(specialist)))
                .andExpect(status().isNotFound());
        mvc.perform(post("/api/v1/me/notifications/" + newest + "/read").with(as(reporter)))
                .andExpect(status().isNoContent());
        mvc.perform(post("/api/v1/me/notifications/" + newest + "/read").with(as(reporter)))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/me/notifications").param("unread", "true").with(as(reporter)))
                .andExpect(jsonPath("$.items.length()").value(2))
                .andExpect(jsonPath("$.items[*].id", everyItem(not(newest))));

        mvc.perform(post("/api/v1/me/notifications/read-all").with(as(reporter)))
                .andExpect(jsonPath("$.updated").value(2));
        mvc.perform(get("/api/v1/me/notifications/unread-count").with(as(reporter)))
                .andExpect(jsonPath("$.count").value(0));
    }

    @Test
    void notificationsNeedAnAccessToken() throws Exception {
        mvc.perform(get("/api/v1/me/notifications")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/me/notifications/stream")).andExpect(status().isUnauthorized());
    }

    private void awaitNotification(AppUser user, String field, String id, String type) {
        await().atMost(WAIT).untilAsserted(() ->
                mvc.perform(get("/api/v1/me/notifications").param("limit", "100").with(as(user)))
                        .andExpect(jsonPath("$.items[?(@.%s == '%s')].type".formatted(field, id),
                                hasItem(type))));
    }

    private List<String> types(AppUser user) throws Exception {
        return read(mvc.perform(get("/api/v1/me/notifications").param("limit", "100")
                .with(as(user))).andReturn(), "$.items[*].type");
    }

    private static String body(MvcResult result) throws Exception {
        return result.getResponse().getContentAsString(StandardCharsets.UTF_8);
    }
}
