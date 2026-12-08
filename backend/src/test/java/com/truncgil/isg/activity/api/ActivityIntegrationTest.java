package com.truncgil.isg.activity.api;

import static org.awaitility.Awaitility.await;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.truncgil.isg.testsupport.IntegrationTest;
import com.truncgil.isg.testsupport.WorkflowTestSupport;
import com.truncgil.isg.user.domain.AppUser;
import com.truncgil.isg.user.domain.MemberRole;
import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class ActivityIntegrationTest extends WorkflowTestSupport {

    private String reportId;
    private String wo;

    @BeforeEach
    void setUp() throws Exception {
        createCast();
        reportId = reviewedReport();
        wo = workOrderFrom(reportId);
    }

    @Test
    void workOrderTimelineKeepsEveryStepWithItsReason() throws Exception {
        workOrderCommand(manager, wo, "assign", "{\"assigneeId\":\"%s\"}".formatted(staff.getId()));
        workOrderCommand(staff, wo, "start", null);
        workOrderCommand(staff, wo, "hold", "{\"reason\":\"OTHER\",\"note\":\"Vinç bekleniyor\"}");
        workOrderCommand(staff, wo, "resume", null);
        workOrderCommand(staff, wo, "resolve", """
                {"resolutionNote":"Kablo kanala alındı","attachmentIds":["%s"]}"""
                .formatted(evidencePhoto(staff)));
        workOrderCommand(specialist, wo, "reopen", "{\"reason\":\"Kapak takılmamış\"}");

        await().atMost(Duration.ofSeconds(10)).untilAsserted(() ->
                mvc.perform(get("/api/v1/work-orders/" + wo + "/timeline").with(as(manager)))
                        .andExpect(jsonPath("$.items[*].eventType").value(contains(
                                "WORK_ORDER_CREATE", "WORK_ORDER_ASSIGN", "WORK_ORDER_START",
                                "WORK_ORDER_HOLD", "WORK_ORDER_RESUME", "WORK_ORDER_RESOLVE",
                                "WORK_ORDER_REOPEN"))));
        mvc.perform(get("/api/v1/work-orders/" + wo + "/timeline").with(as(manager)))
                .andExpect(jsonPath("$.items[0].toStatus").value("OPEN"))
                .andExpect(jsonPath("$.items[0].details.priority").value("P2"))
                .andExpect(jsonPath("$.items[3].details.note").value("Vinç bekleniyor"))
                .andExpect(jsonPath("$.items[6].fromStatus").value("RESOLVED"))
                .andExpect(jsonPath("$.items[6].details.reason").value("Kapak takılmamış"))
                .andExpect(jsonPath("$.items[6].actorName").value("Test Kullanıcı"));
    }

    @Test
    void timelinePagesFollowTheCursor() throws Exception {
        workOrderCommand(manager, wo, "assign", "{\"assigneeId\":\"%s\"}".formatted(staff.getId()));
        workOrderCommand(staff, wo, "start", null);
        await().atMost(Duration.ofSeconds(10)).untilAsserted(() ->
                mvc.perform(get("/api/v1/work-orders/" + wo + "/timeline").with(as(manager)))
                        .andExpect(jsonPath("$.items.length()").value(3)));

        MvcResult first = mvc.perform(get("/api/v1/work-orders/" + wo + "/timeline")
                        .param("limit", "2").with(as(manager)))
                .andExpect(jsonPath("$.items.length()").value(2))
                .andExpect(jsonPath("$.nextCursor").isNotEmpty())
                .andReturn();

        mvc.perform(get("/api/v1/work-orders/" + wo + "/timeline").param("limit", "2")
                        .param("after", (String) read(first, "$.nextCursor")).with(as(manager)))
                .andExpect(jsonPath("$.items[*].eventType").value(contains("WORK_ORDER_START")))
                .andExpect(jsonPath("$.nextCursor").doesNotExist());
    }

    @Test
    void reportTimelineFollowsTheWorkOrderToClosure() throws Exception {
        workOrderCommand(manager, wo, "assign", "{\"assigneeId\":\"%s\"}".formatted(staff.getId()));
        workOrderCommand(staff, wo, "start", null);
        workOrderCommand(staff, wo, "resolve", """
                {"resolutionNote":"Tamam","attachmentIds":["%s"]}""".formatted(evidencePhoto(staff)));
        workOrderCommand(specialist, wo, "verify", null);

        await().atMost(Duration.ofSeconds(10)).untilAsserted(() ->
                mvc.perform(get("/api/v1/reports/" + reportId + "/timeline").with(as(reporter)))
                        .andExpect(jsonPath("$.items[*].eventType").value(contains(
                                "REPORT_SUBMIT", "REPORT_REVIEW", "REPORT_CONVERT",
                                "REPORT_CLOSE"))));
        mvc.perform(get("/api/v1/reports/" + reportId + "/timeline").with(as(reporter)))
                .andExpect(jsonPath("$.items[2].details.woNo").isNotEmpty());
    }

    @Test
    void peopleInvolvedCommentAndOthersCannotSee() throws Exception {
        comment(manager, "/api/v1/work-orders/" + wo + "/comments", "Malzeme depoda var mı?")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.authorId").value(manager.getId().toString()));
        comment(reporter, "/api/v1/reports/" + reportId + "/comments", "Kablo hâlâ açıkta")
                .andExpect(status().isCreated());

        AppUser outsider = member(createUnit(), MemberRole.MANAGER);
        comment(outsider, "/api/v1/work-orders/" + wo + "/comments", "Merhaba")
                .andExpect(status().isNotFound());
        comment(createUser("EMPLOYEE"), "/api/v1/reports/" + reportId + "/comments", "Merhaba")
                .andExpect(status().isNotFound());
        comment(manager, "/api/v1/work-orders/" + wo + "/comments", " ")
                .andExpect(status().isBadRequest());

        mvc.perform(get("/api/v1/work-orders/" + wo + "/comments").with(as(specialist)))
                .andExpect(jsonPath("$.items[*].body").value(contains("Malzeme depoda var mı?")));
        await().atMost(Duration.ofSeconds(10)).untilAsserted(() ->
                mvc.perform(get("/api/v1/work-orders/" + wo + "/timeline").with(as(manager)))
                        .andExpect(jsonPath("$.items[*].eventType").value(hasItem("COMMENT"))));
    }

    @Test
    void specialistsMoveDueDatesWithAReason() throws Exception {
        Instant response = Instant.parse("2027-01-04T09:00:00Z");
        String body = """
                {"responseDueAt":"%s","resolutionDueAt":"%s","reason":"Yedek parça 4 Ocak'ta gelecek"}""";

        workOrderCommand(manager, wo, "due-dates",
                body.formatted(response, response.plusSeconds(3600)))
                .andExpect(status().isForbidden());
        workOrderCommand(specialist, wo, "due-dates",
                body.formatted(response, response.minusSeconds(60)))
                .andExpect(jsonPath("$.code").value("INVALID_DUE_DATES"));
        workOrderCommand(specialist, wo, "due-dates",
                body.formatted(response, response.plusSeconds(3600)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.responseDueAt").value("2027-01-04T09:00:00Z"));

        await().atMost(Duration.ofSeconds(10)).untilAsserted(() ->
                mvc.perform(get("/api/v1/work-orders/" + wo + "/timeline").with(as(specialist)))
                        .andExpect(jsonPath("$.items[1].eventType")
                                .value("WORK_ORDER_CHANGE_DUE_DATES"))
                        .andExpect(jsonPath("$.items[1].details.reason")
                                .value("Yedek parça 4 Ocak'ta gelecek"))
                        .andExpect(jsonPath("$.items[1].details.previousResponseDueAt")
                                .isNotEmpty()));
    }

    private ResultActions comment(AppUser user, String path, String body) throws Exception {
        return mvc.perform(post(path).with(as(user)).contentType(MediaType.APPLICATION_JSON)
                .content("{\"body\":\"%s\"}".formatted(body)));
    }
}
