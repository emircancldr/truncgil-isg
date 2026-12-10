package com.truncgil.isg.analytics.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.truncgil.isg.testsupport.IntegrationTest;
import com.truncgil.isg.testsupport.PdfText;
import com.truncgil.isg.testsupport.WorkflowTestSupport;
import com.truncgil.isg.user.domain.AppUser;
import com.truncgil.isg.user.domain.MemberRole;
import java.time.Duration;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

/**
 * UAT-06 at API level: the OHS specialist verifies and closes the work, the linked report closes,
 * the reporter is told and a PDF closure form with photos before and after is printed.
 */
@IntegrationTest
class ClosureFormIntegrationTest extends WorkflowTestSupport {

    private String reportId;
    private UUID beforePhoto;

    @BeforeEach
    void setUp() throws Exception {
        createCast();
        beforePhoto = uploadPhoto(reporter);
        MvcResult created = mvc.perform(post("/api/v1/reports").with(as(reporter))
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"type":"UNSAFE_CONDITION","description":"Pano kapağı açık, \
                                iletkenler açıkta","source":"IOS","attachmentIds":["%s"],
                                 "position":{"type":"Point","coordinates":[%s,41.005]}}"""
                                .formatted(beforePhoto, siteLongitude())))
                .andExpect(status().isCreated()).andReturn();
        reportId = read(created, "$.id");
        command(specialist, "/api/v1/reports/" + reportId + "/review", "\"0\"", null)
                .andExpect(status().isOk());
    }

    @Test
    void closedWorkClosesTheReportAndPrintsTheForm() throws Exception {
        String wo = workOrderFrom(reportId);
        workOrderCommand(manager, wo, "assign", "{\"assigneeId\":\"%s\"}".formatted(staff.getId()));
        workOrderCommand(staff, wo, "start", null);
        workOrderCommand(staff, wo, "hold", "{\"reason\":\"MATERIAL\",\"note\":\"Şalter yok\"}");
        workOrderCommand(staff, wo, "resume", null);
        UUID afterPhoto = evidencePhoto(staff);
        workOrderCommand(staff, wo, "resolve", """
                {"resolutionNote":"Kapak değiştirildi, kilit takıldı","attachmentIds":["%s"]}"""
                .formatted(afterPhoto));
        workOrderCommand(specialist, wo, "verify", null)
                .andExpect(jsonPath("$.status").value("CLOSED"));
        String woNo = read(mvc.perform(get("/api/v1/work-orders/" + wo).with(as(specialist)))
                .andReturn(), "$.woNo");

        await().atMost(Duration.ofSeconds(10)).untilAsserted(() -> {
            mvc.perform(get("/api/v1/reports/" + reportId).with(as(reporter)))
                    .andExpect(jsonPath("$.status").value("CLOSED"));
            mvc.perform(get("/api/v1/me/notifications").with(as(reporter)))
                    .andExpect(jsonPath("$.items[?(@.reportId == '%s')].type".formatted(reportId))
                            .value(org.hamcrest.Matchers.hasItem("REPORT_CLOSED")));
            thumbnailReady(reporter, beforePhoto);
            thumbnailReady(staff, afterPhoto);
        });

        // The reporter sees how the report was resolved, with the photo taken after the repair.
        mvc.perform(get("/api/v1/reports/" + reportId).with(as(reporter)))
                .andExpect(jsonPath("$.closure.woNo").value(woNo))
                .andExpect(jsonPath("$.closure.resolutionNote")
                        .value("Kapak değiştirildi, kilit takıldı"))
                .andExpect(jsonPath("$.closure.photos.length()").value(1))
                .andExpect(jsonPath("$.closure.photos[0].id").value(afterPhoto.toString()))
                .andExpect(jsonPath("$.closure.photos[0].thumbnailUrl").isNotEmpty());

        byte[] pdf = mvc.perform(get("/api/v1/work-orders/" + wo + "/closure-form.pdf")
                        .with(as(specialist)))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", MediaType.APPLICATION_PDF_VALUE))
                .andExpect(header().string("Content-Disposition",
                        "attachment; filename=\"" + woNo + "-kapanis-formu.pdf\""))
                .andReturn().getResponse().getContentAsByteArray();
        String text = PdfText.text(pdf);
        assertThat(text).contains("İŞ EMRİ KAPANIŞ FORMU", woNo, "Kapandı",
                "Kapak değiştirildi, kilit takıldı", "Doğrulandı ve kapatıldı",
                "Malzeme bekleniyor: Şalter yok", "zamanında", specialist.getFullName());
        assertThat(text).doesNotContain("kapanmadan üretildi");
        assertThat(PdfText.images(pdf)).isEqualTo(2);
    }

    @Test
    void openWorkPrintsADraftAndAccessIsChecked() throws Exception {
        String wo = workOrderFrom(reportId);
        byte[] pdf = mvc.perform(get("/api/v1/work-orders/" + wo + "/closure-form.pdf")
                        .with(as(manager)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray();
        assertThat(PdfText.text(pdf)).contains("kapanmadan üretildi", "Fotoğraf yok.");
        mvc.perform(get("/api/v1/reports/" + reportId).with(as(reporter)))
                .andExpect(jsonPath("$.closure").doesNotExist());

        AppUser otherManager = member(createUnit(), MemberRole.MANAGER);
        mvc.perform(get("/api/v1/work-orders/" + wo + "/closure-form.pdf").with(as(otherManager)))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/v1/work-orders/" + wo + "/closure-form.pdf").with(as(staff)))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/work-orders/" + UUID.randomUUID() + "/closure-form.pdf")
                        .with(as(specialist)))
                .andExpect(status().isNotFound());
    }

    private void thumbnailReady(AppUser owner, UUID attachment) throws Exception {
        mvc.perform(get("/api/v1/attachments/" + attachment).with(as(owner)))
                .andExpect(jsonPath("$.thumbnailUrl").isNotEmpty());
    }
}
