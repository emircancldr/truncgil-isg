package com.truncgil.isg.notification.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

import com.truncgil.isg.sla.application.EscalationJob;
import com.truncgil.isg.testsupport.IntegrationTest;
import com.truncgil.isg.testsupport.WorkflowTestSupport;
import com.truncgil.isg.user.domain.AppUser;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;

/** UAT-05: SLA warnings go to the people of the escalation level (plan, section 5.5). */
@IntegrationTest
class EscalationNotificationIntegrationTest extends WorkflowTestSupport {

    @Autowired private EscalationJob job;
    @Autowired private JdbcClient jdbc;

    @Test
    void eachEscalationLevelReachesItsPeople() throws Exception {
        createCast();
        AppUser executive = createUser("EMPLOYEE", "EXECUTIVE");
        String wo = workOrderFrom(reviewedReport());
        Instant opened = jdbc.sql("SELECT created_at FROM work_order WHERE id = :id")
                .param("id", UUID.fromString(wo)).query(Timestamp.class).single().toInstant();

        // P2: the response is due after 4 hours; after 5 hours levels 1 and 2 are reached.
        job.scan(opened.plus(Duration.ofHours(5)));
        await().atMost(Duration.ofSeconds(10)).untilAsserted(() -> {
            assertThat(slaTitles(manager, wo)).containsExactlyInAnyOrder(
                    wo(wo) + " müdahale süresi dolmak üzere", wo(wo) + " müdahale süresi aşıldı");
            assertThat(slaTitles(specialist, wo))
                    .containsExactly(wo(wo) + " müdahale süresi aşıldı");
        });
        assertThat(slaTitles(executive, wo)).isEmpty();

        // The resolution was due after 2 days; after 4 days it is twice late: level 3.
        job.scan(opened.plus(Duration.ofDays(4)));
        await().atMost(Duration.ofSeconds(10)).untilAsserted(() ->
                assertThat(slaTitles(executive, wo))
                        .containsExactly(wo(wo) + " çözüm süresi iki katına ulaştı"));
    }

    private String wo(String id) {
        return jdbc.sql("SELECT wo_no FROM work_order WHERE id = :id")
                .param("id", UUID.fromString(id)).query(String.class).single();
    }

    private List<String> slaTitles(AppUser user, String wo) throws Exception {
        return read(mvc.perform(get("/api/v1/me/notifications").param("limit", "100")
                        .with(as(user))).andReturn(),
                "$.items[?(@.type == 'SLA_THRESHOLD' && @.workOrderId == '" + wo + "')].title");
    }
}
