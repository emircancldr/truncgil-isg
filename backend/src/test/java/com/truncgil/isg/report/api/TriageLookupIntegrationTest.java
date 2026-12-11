package com.truncgil.isg.report.api;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.truncgil.isg.organization.domain.Unit;
import com.truncgil.isg.organization.domain.UnitType;
import com.truncgil.isg.testsupport.IntegrationTest;
import com.truncgil.isg.testsupport.WorkflowTestSupport;
import java.time.Instant;
import java.util.Locale;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** What the OHS triage screens read: the waiting queue, open work orders, units and SLA terms. */
@IntegrationTest
class TriageLookupIntegrationTest extends WorkflowTestSupport {

    private Instant start;

    @BeforeEach
    void setUp() {
        createCast();
        start = Instant.now();
    }

    @Test
    void queueListsNewAndReviewedReportsLongestWaitingFirst() throws Exception {
        String first = reviewedReport();
        String second = reviewedReport();
        workOrderFrom(second);
        String third = reviewedReport();

        mvc.perform(get("/api/v1/reports").with(as(specialist))
                        .param("status", "SUBMITTED", "UNDER_REVIEW")
                        .param("from", start.toString())
                        .param("sort", "createdAt,asc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.content[0].id").value(first))
                .andExpect(jsonPath("$.content[1].id").value(third));
        mvc.perform(get("/api/v1/reports").with(as(specialist))
                        .param("from", start.toString()))
                .andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.content[0].id").value(third));
        mvc.perform(get("/api/v1/reports").with(as(specialist)).param("sort", "reporterId"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void openWorkOrdersAreFoundByNumberOrTitle() throws Exception {
        String wo = workOrderFrom(reviewedReport());
        String woNo = read(mvc.perform(get("/api/v1/work-orders/" + wo).with(as(specialist)))
                .andReturn(), "$.woNo");

        mvc.perform(get("/api/v1/work-orders").with(as(specialist))
                        .param("q", woNo.toLowerCase(Locale.ROOT))
                        .param("status", "OPEN", "ASSIGNED", "IN_PROGRESS"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(wo));
        mvc.perform(get("/api/v1/work-orders").with(as(specialist))
                        .param("q", woNo).param("status", "CLOSED"))
                .andExpect(jsonPath("$.totalElements").value(0));
        mvc.perform(get("/api/v1/work-orders").with(as(specialist))
                        .param("q", "KABLO").param("unitId", unit.getId().toString()))
                .andExpect(jsonPath("$.content[*].id").value(hasItem(wo)));
    }

    @Test
    void reportNamesItsReporterAndTheWorkOrderItWentTo() throws Exception {
        String report = reviewedReport();
        mvc.perform(get("/api/v1/reports/" + report).with(as(specialist)))
                .andExpect(jsonPath("$.context.reporterName").value("Test Kullanıcı"))
                .andExpect(jsonPath("$.context.workOrder").doesNotExist());

        String wo = workOrderFrom(report);

        mvc.perform(get("/api/v1/reports/" + report).with(as(specialist)))
                .andExpect(jsonPath("$.context.workOrder.id").value(wo))
                .andExpect(jsonPath("$.context.workOrder.status").value("OPEN"))
                .andExpect(jsonPath("$.context.workOrder.linkType").value("ORIGIN"));
    }

    @Test
    void specialistsReadActiveUnitsAndSlaTerms() throws Exception {
        Unit retired = new Unit(unique("U"), "Kapanan Birim", UnitType.UNIT);
        retired.deactivate();
        units.save(retired);

        mvc.perform(get("/api/v1/catalog/units").with(as(specialist)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id").value(hasItem(unit.getId().toString())))
                .andExpect(jsonPath("$[*].id").value(not(hasItem(retired.getId().toString()))));
        mvc.perform(get("/api/v1/sla-policies").with(as(specialist)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].priority").value("P1"))
                .andExpect(jsonPath("$[0].responseMinutes").value(60))
                .andExpect(jsonPath("$[0].resolutionMinutes").value(480));

        mvc.perform(get("/api/v1/catalog/units").with(as(reporter)))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/sla-policies").with(as(reporter)))
                .andExpect(status().isForbidden());
    }
}
