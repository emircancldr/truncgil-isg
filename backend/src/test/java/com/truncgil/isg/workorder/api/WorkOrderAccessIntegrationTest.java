package com.truncgil.isg.workorder.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.truncgil.isg.testsupport.IntegrationTest;
import com.truncgil.isg.testsupport.WorkflowTestSupport;
import com.truncgil.isg.user.domain.AppUser;
import com.truncgil.isg.user.domain.MemberRole;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** Scope, roles, optimistic locking and UAT-03 (two managers assign at the same time). */
@IntegrationTest
class WorkOrderAccessIntegrationTest extends WorkflowTestSupport {

    private String wo;

    @BeforeEach
    void setUp() throws Exception {
        createCast();
        wo = workOrderFrom(reviewedReport());
    }

    @Test
    void twoManagersAssigningAtOnceGetOneSuccessAndOneConflict() throws Exception {
        AppUser secondManager = member(unit, MemberRole.MANAGER);
        AppUser otherStaff = member(unit, MemberRole.STAFF);
        String etag = etag(get("/api/v1/work-orders/" + wo), manager);
        CountDownLatch go = new CountDownLatch(1);
        Callable<Integer> first = assignment(manager, staff, etag, go);
        Callable<Integer> second = assignment(secondManager, otherStaff, etag, go);
        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            List<Future<Integer>> results = List.of(pool.submit(first), pool.submit(second));
            go.countDown();
            List<Integer> statuses = List.of(results.get(0).get(), results.get(1).get());
            assertThat(statuses).containsExactlyInAnyOrder(200, 409);
        } finally {
            pool.shutdown();
        }
        mvc.perform(get("/api/v1/work-orders/" + wo).with(as(manager)))
                .andExpect(jsonPath("$.assignments.length()").value(1));
    }

    @Test
    void staleOrMissingETagsAreRejected() throws Exception {
        String etag = etag(get("/api/v1/work-orders/" + wo), manager);
        String assign = "{\"assigneeId\":\"%s\"}".formatted(staff.getId());

        command(manager, "/api/v1/work-orders/" + wo + "/assign", etag, assign)
                .andExpect(status().isOk());
        command(manager, "/api/v1/work-orders/" + wo + "/return", etag, "{\"reason\":\"x\"}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("VERSION_CONFLICT"));
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .post("/api/v1/work-orders/" + wo + "/start").with(as(staff)))
                .andExpect(status().isPreconditionRequired());
    }

    @Test
    void everyoneSeesOnlyTheirScopeAndActsOnlyInTheirRole() throws Exception {
        AppUser outsider = member(createUnit(), MemberRole.MANAGER);

        mvc.perform(get("/api/v1/work-orders/" + wo).with(as(outsider)))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/v1/work-orders").with(as(reporter)))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/work-orders").param("unitId", unit.getId().toString())
                        .with(as(manager)))
                .andExpect(jsonPath("$.totalElements").value(1));
        mvc.perform(get("/api/v1/work-orders").with(as(staff)))
                .andExpect(jsonPath("$.totalElements").value(0));

        workOrderCommand(staff, wo, "assign", "{\"assigneeId\":\"%s\"}".formatted(staff.getId()))
                .andExpect(status().isNotFound());
        workOrderCommand(specialist, wo, "assign",
                "{\"assigneeId\":\"%s\"}".formatted(staff.getId()))
                .andExpect(status().isForbidden());
        workOrderCommand(manager, wo, "verify", null).andExpect(status().isForbidden());
        workOrderCommand(specialist, wo, "verify", null)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVALID_TRANSITION"));

        workOrderCommand(manager, wo, "assign", "{\"assigneeId\":\"%s\"}".formatted(staff.getId()));
        mvc.perform(get("/api/v1/work-orders").with(as(staff)))
                .andExpect(jsonPath("$.totalElements").value(1));
        workOrderCommand(manager, wo, "start", null).andExpect(status().isForbidden());
    }

    private Callable<Integer> assignment(AppUser byManager, AppUser assignee, String etag,
            CountDownLatch go) {
        return () -> {
            go.await();
            return command(byManager, "/api/v1/work-orders/" + wo + "/assign", etag,
                    "{\"assigneeId\":\"%s\"}".formatted(assignee.getId()))
                    .andReturn().getResponse().getStatus();
        };
    }
}
