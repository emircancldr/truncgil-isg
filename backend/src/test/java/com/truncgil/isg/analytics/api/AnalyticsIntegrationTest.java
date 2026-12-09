package com.truncgil.isg.analytics.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.closeTo;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.truncgil.isg.testsupport.IntegrationTest;
import com.truncgil.isg.testsupport.WorkflowTestSupport;
import com.truncgil.isg.user.domain.AppUser;
import java.io.ByteArrayInputStream;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;

/**
 * Dashboard, map layers and the Excel export (FR-RPR-01..03) and their scope: OHS and
 * executives see every unit, managers their units, other users nothing. Every query filters on
 * the test's own unit, so data of other tests in the shared database does not count.
 */
@IntegrationTest
class AnalyticsIntegrationTest extends WorkflowTestSupport {

    @Autowired private JdbcClient jdbc;
    private String workOrder;

    @BeforeEach
    void setUp() throws Exception {
        createCast();
        workOrder = workOrderFrom(reviewedReport());
    }

    @Test
    void summaryCountsOpenAndOverdueWorkOfTheUnit() throws Exception {
        summary(specialist).andExpect(status().isOk())
                .andExpect(jsonPath("$.open").value(1))
                .andExpect(jsonPath("$.overdue").value(0))
                .andExpect(jsonPath("$.opened").value(1))
                .andExpect(jsonPath("$.onTimeRate").value(nullValue()))
                .andExpect(jsonPath("$.distributions.byUnit[0].key").value(unit.getId().toString()))
                .andExpect(jsonPath("$.distributions.byPriority[0].label").value("P2 Yüksek"))
                .andExpect(jsonPath("$.distributions.byStatus[0].label").value("Açık"))
                .andExpect(jsonPath("$.distributions.byLocation[0].count").value(1));

        jdbc.sql("UPDATE work_order SET response_due_at = now() - interval '1 hour', "
                        + "resolution_due_at = now() + interval '1 day' WHERE id = CAST(:id AS uuid)")
                .param("id", workOrder).update();
        summary(specialist).andExpect(jsonPath("$.overdue").value(1));
    }

    @Test
    void finishedWorkGivesTimesAndOnTimeRate() throws Exception {
        workOrderCommand(manager, workOrder, "assign",
                "{\"assigneeId\":\"%s\"}".formatted(staff.getId()));
        workOrderCommand(staff, workOrder, "start", null);
        workOrderCommand(staff, workOrder, "resolve", """
                {"resolutionNote":"Kablo kanala alındı","attachmentIds":["%s"]}"""
                .formatted(evidencePhoto(staff)));
        workOrderCommand(specialist, workOrder, "verify", null)
                .andExpect(jsonPath("$.status").value("CLOSED"));

        summary(specialist)
                .andExpect(jsonPath("$.open").value(0))
                .andExpect(jsonPath("$.resolved").value(1))
                .andExpect(jsonPath("$.closed").value(1))
                .andExpect(jsonPath("$.onTimeRate").value(1.0))
                .andExpect(jsonPath("$.avgResponseMinutes").value(closeTo(0.0, 5.0)))
                .andExpect(jsonPath("$.avgResolutionMinutes").value(closeTo(0.0, 5.0)));
        mvc.perform(get("/api/v1/dashboard/trends").with(as(specialist))
                        .param("unitId", unit.getId().toString())
                        .param("from", Instant.now().minus(2, ChronoUnit.DAYS).toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.interval").value("DAY"))
                .andExpect(jsonPath("$.points[-1:].opened").value(1))
                .andExpect(jsonPath("$.points[-1:].reported").value(1))
                .andExpect(jsonPath("$.points[-1:].closed").value(1));
    }

    @Test
    void managersSeeOnlyTheirUnitsAndOthersNothing() throws Exception {
        mvc.perform(get("/api/v1/dashboard/summary").with(as(manager)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.open").value(1));
        AppUser otherManager = member(createUnit(), com.truncgil.isg.user.domain.MemberRole.MANAGER);
        summary(otherManager).andExpect(jsonPath("$.open").value(0));
        summary(createUser("EMPLOYEE", "EXECUTIVE")).andExpect(jsonPath("$.open").value(1));
        summary(staff).andExpect(status().isForbidden());
        summary(reporter).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/map/heatmap").with(as(staff))).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/exports/work-orders.xlsx").with(as(reporter)))
                .andExpect(status().isForbidden());
    }

    @Test
    void periodsAreChecked() throws Exception {
        Instant now = Instant.now();
        mvc.perform(get("/api/v1/dashboard/summary").with(as(specialist))
                        .param("from", now.toString()).param("to", now.minusSeconds(60).toString()))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("INVALID_PERIOD"));
        mvc.perform(get("/api/v1/dashboard/trends").with(as(specialist))
                        .param("from", now.minus(400, ChronoUnit.DAYS).toString()))
                .andExpect(jsonPath("$.code").value("INVALID_PERIOD"));
    }

    @Test
    void mapShowsWorkOrdersAtTheReportPositionAndReportDensity() throws Exception {
        mvc.perform(get("/api/v1/map/work-orders").with(as(specialist))
                        .param("unitId", unit.getId().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.type").value("FeatureCollection"))
                .andExpect(jsonPath("$.truncated").value(false))
                .andExpect(jsonPath("$.features", hasSize(1)))
                .andExpect(jsonPath("$.features[0].geometry.type").value("Point"))
                .andExpect(jsonPath("$.features[0].geometry.coordinates[1]").value(closeTo(41.005, 1e-9)))
                .andExpect(jsonPath("$.features[0].properties.id").value(workOrder))
                .andExpect(jsonPath("$.features[0].properties.status").value("OPEN"));
        mvc.perform(get("/api/v1/map/work-orders").with(as(specialist))
                        .param("unitId", unit.getId().toString()).param("status", "CLOSED"))
                .andExpect(jsonPath("$.features", hasSize(0)));
        mvc.perform(get("/api/v1/map/work-orders").with(as(specialist)).param("status", "DONE"))
                .andExpect(jsonPath("$.code").value("INVALID_STATUS"));
        mvc.perform(get("/api/v1/map/heatmap").with(as(manager)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.features", hasSize(1)))
                .andExpect(jsonPath("$.features[0].properties.weight").value(1));
    }

    @Test
    void exportWritesTheFilteredWorkOrdersToExcel() throws Exception {
        byte[] file = mvc.perform(get("/api/v1/exports/work-orders.xlsx").with(as(manager))
                        .param("status", "OPEN"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", ExportController.XLSX))
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(header().string("Content-Disposition",
                        org.hamcrest.Matchers.startsWith("attachment; filename=\"is-emirleri-")))
                .andReturn().getResponse().getContentAsByteArray();
        try (Workbook workbook = new XSSFWorkbook(new ByteArrayInputStream(file))) {
            Sheet sheet = workbook.getSheetAt(0);
            assertThat(sheet.getRow(0).getCell(0).getStringCellValue()).isEqualTo("İş emri no");
            assertThat(sheet.getLastRowNum()).isEqualTo(1);
            assertThat(sheet.getRow(1).getCell(3).getStringCellValue()).isEqualTo("Açık");
            assertThat(sheet.getRow(1).getCell(5).getStringCellValue()).isEqualTo(unit.getName());
            assertThat(sheet.getRow(1).getCell(10).getLocalDateTimeCellValue()).isNotNull();
        }
        mvc.perform(get("/api/v1/exports/work-orders.xlsx").with(as(manager))
                        .param("status", "CLOSED"))
                .andExpect(status().isOk());
    }

    private org.springframework.test.web.servlet.ResultActions summary(AppUser user)
            throws Exception {
        return mvc.perform(get("/api/v1/dashboard/summary").with(as(user))
                .param("unitId", unit.getId().toString()));
    }
}
