package com.truncgil.isg.workorder.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.hamcrest.Matchers.matchesPattern;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.truncgil.isg.testsupport.IntegrationTest;
import com.truncgil.isg.testsupport.WorkflowTestSupport;
import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

/** A report from submission to closure through every work order state. */
@IntegrationTest
class WorkOrderFlowIntegrationTest extends WorkflowTestSupport {

    @BeforeEach
    void setUp() {
        createCast();
    }

    @Test
    void reportIsConvertedRepairedVerifiedAndClosed() throws Exception {
        String reportId = reviewedReport();
        String reportETag = etag(get("/api/v1/reports/" + reportId), specialist);
        command(specialist, "/api/v1/reports/" + reportId + "/convert", reportETag, """
                {"title":"Açık kablo","unitId":"%s","priority":"P1"}""".formatted(unit.getId()))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("INTERIM_MEASURE_REQUIRED"));

        Instant before = Instant.now();
        MvcResult converted = command(specialist, "/api/v1/reports/" + reportId + "/convert",
                reportETag, """
                        {"title":"Açık kablo","unitId":"%s","priority":"P1",
                         "interimMeasure":"Pano kilitlendi, alan şeritle kapatıldı"}"""
                        .formatted(unit.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.report.status").value("CONVERTED"))
                .andExpect(jsonPath("$.workOrder.woNo").value(matchesPattern("IE-\\d{4}-\\d{6}")))
                .andReturn();
        String wo = read(converted, "$.workOrder.id");

        MvcResult detail = mvc.perform(get("/api/v1/work-orders/" + wo).with(as(manager)))
                .andExpect(jsonPath("$.status").value("OPEN"))
                .andExpect(jsonPath("$.reports[0].linkType").value("ORIGIN"))
                .andReturn();
        Instant responseDue = Instant.parse(read(detail, "$.responseDueAt"));
        Instant resolutionDue = Instant.parse(read(detail, "$.resolutionDueAt"));
        assertThat(Duration.between(responseDue, resolutionDue)).isEqualTo(Duration.ofHours(7));
        assertThat(responseDue).isBetween(before.plusSeconds(3590), Instant.now().plusSeconds(3610));

        workOrderCommand(manager, wo, "assign", "{\"assigneeId\":\"%s\"}".formatted(staff.getId()))
                .andExpect(jsonPath("$.status").value("ASSIGNED"));
        workOrderCommand(staff, wo, "start", null).andExpect(jsonPath("$.status").value("IN_PROGRESS"));
        workOrderCommand(staff, wo, "hold", "{\"reason\":\"MATERIAL\"}")
                .andExpect(jsonPath("$.status").value("ON_HOLD"));
        workOrderCommand(manager, wo, "resume", null)
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.holds[0].endedAt").isNotEmpty());

        // UAT-04: no "after" photo, no completion.
        workOrderCommand(staff, wo, "resolve", """
                {"resolutionNote":"Kablo kanala alındı","attachmentIds":[]}""")
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("EVIDENCE_REQUIRED"));
        workOrderCommand(staff, wo, "resolve", """
                {"resolutionNote":"Kablo kanala alındı","attachmentIds":["%s"]}"""
                .formatted(evidencePhoto(staff)))
                .andExpect(jsonPath("$.status").value("RESOLVED"))
                .andExpect(jsonPath("$.evidence[0].kind").value("PHOTO"));

        workOrderCommand(specialist, wo, "verify", null)
                .andExpect(jsonPath("$.status").value("CLOSED"))
                .andExpect(jsonPath("$.closedBy").value(specialist.getId().toString()));
        awaitReportStatus(reportId, "CLOSED");
    }

    @Test
    void returnedWorkIsReroutedAndSentBackWorkIsCounted() throws Exception {
        String wo = workOrderFrom(reviewedReport());
        var otherUnit = createUnit();
        var otherManager = member(otherUnit, com.truncgil.isg.user.domain.MemberRole.MANAGER);

        workOrderCommand(manager, wo, "return", "{\"reason\":\"Bizim birimin işi değil\"}")
                .andExpect(jsonPath("$.status").value("RETURNED"));
        workOrderCommand(specialist, wo, "reroute", "{\"unitId\":\"%s\"}".formatted(unit.getId()))
                .andExpect(jsonPath("$.code").value("SAME_UNIT"));
        workOrderCommand(specialist, wo, "reroute",
                "{\"unitId\":\"%s\"}".formatted(otherUnit.getId()))
                .andExpect(jsonPath("$.status").value("OPEN"));

        mvc.perform(get("/api/v1/work-orders/" + wo).with(as(manager)))
                .andExpect(status().isNotFound());
        var otherStaff = member(otherUnit, com.truncgil.isg.user.domain.MemberRole.STAFF);
        workOrderCommand(otherManager, wo, "assign",
                "{\"assigneeId\":\"%s\"}".formatted(staff.getId()))
                .andExpect(jsonPath("$.code").value("INVALID_ASSIGNEE"));
        workOrderCommand(otherManager, wo, "assign",
                "{\"assigneeId\":\"%s\"}".formatted(otherStaff.getId()));
        workOrderCommand(otherStaff, wo, "start", null);
        workOrderCommand(otherStaff, wo, "resolve", """
                {"resolutionNote":"Tamam","attachmentIds":["%s"]}"""
                .formatted(evidencePhoto(otherStaff)));

        workOrderCommand(specialist, wo, "reopen", "{\"reason\":\"Kablo hâlâ açıkta\"}")
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.assigneeId").value(otherStaff.getId().toString()))
                .andExpect(jsonPath("$.reopenCount").value(1));
    }

    @Test
    void cancelledWorkSendsItsReportsBackToReview() throws Exception {
        String reportId = reviewedReport();
        String wo = workOrderFrom(reportId);
        String duplicate = reviewedReport();
        command(specialist, "/api/v1/reports/" + duplicate + "/link",
                etag(get("/api/v1/reports/" + duplicate), specialist),
                "{\"workOrderId\":\"%s\"}".formatted(wo))
                .andExpect(jsonPath("$.report.status").value("DUPLICATE"));

        workOrderCommand(specialist, wo, "cancel", "{\"reason\":\"Hat söküldü\"}")
                .andExpect(jsonPath("$.status").value("CANCELLED"))
                .andExpect(jsonPath("$.reports").isEmpty());

        awaitReportStatus(reportId, "UNDER_REVIEW");
        awaitReportStatus(duplicate, "UNDER_REVIEW");
        command(specialist, "/api/v1/reports/" + duplicate + "/link",
                etag(get("/api/v1/reports/" + duplicate), specialist),
                "{\"workOrderId\":\"%s\"}".formatted(wo))
                .andExpect(jsonPath("$.code").value("WORK_ORDER_NOT_OPEN"));
        assertThat(workOrderFrom(reportId)).isNotEqualTo(wo);
    }

    @Test
    void rejectedReportKeepsTheReasonAndCannotBeConverted() throws Exception {
        String reportId = reviewedReport();

        command(specialist, "/api/v1/reports/" + reportId + "/reject",
                etag(get("/api/v1/reports/" + reportId), specialist),
                "{\"reason\":\"Fotoğrafta tehlike görünmüyor\"}")
                .andExpect(jsonPath("$.report.status").value("REJECTED"))
                .andExpect(jsonPath("$.report.rejectionReason")
                        .value("Fotoğrafta tehlike görünmüyor"));
        command(specialist, "/api/v1/reports/" + reportId + "/convert",
                etag(get("/api/v1/reports/" + reportId), specialist),
                "{\"title\":\"X\",\"unitId\":\"%s\",\"priority\":\"P3\"}".formatted(unit.getId()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVALID_TRANSITION"));
    }

    private void awaitReportStatus(String reportId, String expected) {
        await().atMost(Duration.ofSeconds(10)).untilAsserted(() ->
                mvc.perform(get("/api/v1/reports/" + reportId).with(as(specialist)))
                        .andExpect(jsonPath("$.status").value(expected)));
    }
}
