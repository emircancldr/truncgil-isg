package com.truncgil.isg.sla.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;

import com.truncgil.isg.shared.domain.Priority;
import com.truncgil.isg.sla.SlaThresholdReached;
import com.truncgil.isg.testsupport.IntegrationTest;
import com.truncgil.isg.testsupport.WorkflowTestSupport;
import com.truncgil.isg.workorder.DueDateCalculator;
import com.truncgil.isg.workorder.DueDates;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.context.event.RecordApplicationEvents;

/** UAT-02 due dates and UAT-05 escalation, with the job run at chosen moments. */
@IntegrationTest
@RecordApplicationEvents
class EscalationIntegrationTest extends WorkflowTestSupport {

    @Autowired private EscalationJob job;
    @Autowired private DueDateCalculator dueDates;
    @Autowired private JdbcClient jdbc;
    @Autowired private ApplicationEvents events;

    private UUID wo;
    private Instant opened;

    @BeforeEach
    void setUp() throws Exception {
        createCast();
        wo = UUID.fromString(workOrderFrom(reviewedReport()));
        opened = jdbc.sql("SELECT created_at FROM work_order WHERE id = :id").param("id", wo)
                .query(java.sql.Timestamp.class).single().toInstant();
    }

    @ParameterizedTest(name = "{0}: response {1} min, resolution {2} min")
    @CsvSource({"P1,60,480", "P2,240,2880", "P3,1440,10080", "P4,4320,43200"})
    void dueDatesFollowThePolicyOfThePriority(Priority priority, long response,
            long resolution) {
        Instant openedAt = Instant.parse("2026-12-08T08:00:00Z");

        DueDates due = dueDates.dueDates(priority, openedAt);

        assertThat(due.responseDueAt()).isEqualTo(openedAt.plus(response, ChronoUnit.MINUTES));
        assertThat(due.resolutionDueAt()).isEqualTo(openedAt.plus(resolution, ChronoUnit.MINUTES));
    }

    @Test
    void thresholdsAreRecordedOnceAndInOrder() {
        // P2: response due after 4 hours, resolution after 2 days.
        job.scan(opened.plus(Duration.ofHours(2)));
        assertThat(thresholds()).isEmpty();

        job.scan(opened.plus(Duration.ofHours(3)));
        assertThat(thresholds()).containsExactly("RESPONSE_WARNING");

        job.scan(opened.plus(Duration.ofHours(3)));
        job.scan(opened.plus(Duration.ofHours(5)));
        assertThat(thresholds()).containsExactly("RESPONSE_WARNING", "RESPONSE_BREACH");
        assertThat(events.stream(SlaThresholdReached.class)
                .filter(e -> e.workOrderId().equals(wo)))
                .extracting(SlaThresholdReached::threshold, SlaThresholdReached::level)
                .containsExactly(org.assertj.core.groups.Tuple.tuple("RESPONSE_WARNING", 1),
                        org.assertj.core.groups.Tuple.tuple("RESPONSE_BREACH", 2));

        job.scan(opened.plus(Duration.ofDays(4)));
        assertThat(thresholds()).containsExactly("RESPONSE_WARNING", "RESPONSE_BREACH",
                "RESOLUTION_BREACH", "RESOLUTION_CRITICAL");
    }

    @Test
    void startedWorkGetsNoResponseThresholds() throws Exception {
        workOrderCommand(manager, wo.toString(), "assign",
                "{\"assigneeId\":\"%s\"}".formatted(staff.getId()));
        workOrderCommand(staff, wo.toString(), "start", null);

        job.scan(opened.plus(Duration.ofHours(5)));

        assertThat(thresholds()).isEmpty();
    }

    @Test
    void lateWorkIsMarkedOverdueAndShowsTheBreachInItsTimeline() {
        Instant now = Instant.now();
        jdbc.sql("""
                UPDATE work_order SET created_at = :opened, response_due_at = :due
                WHERE id = :id""")
                .param("opened", java.sql.Timestamp.from(now.minus(Duration.ofHours(5))))
                .param("due", java.sql.Timestamp.from(now.minus(Duration.ofHours(1))))
                .param("id", wo).update();

        job.run();

        assertThat(thresholds()).containsExactly("RESPONSE_WARNING", "RESPONSE_BREACH");
        await().atMost(Duration.ofSeconds(10)).untilAsserted(() -> {
            mvc.perform(get("/api/v1/work-orders").param("overdue", "true").with(as(manager)))
                    .andExpect(jsonPath("$.content[*].id").value(hasItem(wo.toString())))
                    .andExpect(jsonPath("$.content[0].overdue").value(true));
            mvc.perform(get("/api/v1/work-orders/" + wo + "/timeline").with(as(manager)))
                    .andExpect(jsonPath("$.items[*].eventType")
                            .value(hasItem("SLA_RESPONSE_BREACH")));
        });
    }

    private List<String> thresholds() {
        return jdbc.sql("SELECT type FROM sla_event WHERE work_order_id = :id ORDER BY level, type DESC")
                .param("id", wo).query(String.class).list();
    }
}
