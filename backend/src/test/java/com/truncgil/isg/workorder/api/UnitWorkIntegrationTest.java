package com.truncgil.isg.workorder.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.truncgil.isg.organization.domain.Unit;
import com.truncgil.isg.testsupport.IntegrationTest;
import com.truncgil.isg.testsupport.WorkflowTestSupport;
import com.truncgil.isg.user.domain.AppUser;
import com.truncgil.isg.user.domain.MemberRole;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** What the unit screens read: the team with its workload, and the reports behind the work. */
@IntegrationTest
class UnitWorkIntegrationTest extends WorkflowTestSupport {

    private String report;
    private String wo;

    @BeforeEach
    void setUp() throws Exception {
        createCast();
        report = reviewedReport();
        wo = workOrderFrom(report);
    }

    @Test
    void managerSeesTheTeamWithTheWorkEachMemberHolds() throws Exception {
        String member = "$[0].members[?(@.userId == '%s')]";
        mvc.perform(get("/api/v1/work-orders/teams").with(as(manager)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].unitId").value(unit.getId().toString()))
                .andExpect(jsonPath(member.formatted(staff.getId()) + ".activeWorkOrders")
                        .value(0));

        workOrderCommand(manager, wo, "assign",
                "{\"assigneeId\":\"%s\"}".formatted(staff.getId())).andExpect(status().isOk());

        mvc.perform(get("/api/v1/work-orders/teams").with(as(manager)))
                .andExpect(jsonPath(member.formatted(staff.getId()) + ".activeWorkOrders")
                        .value(1))
                .andExpect(jsonPath(member.formatted(manager.getId()) + ".memberRole")
                        .value("MANAGER"));
    }

    @Test
    void onlyManagersReadTeams() throws Exception {
        mvc.perform(get("/api/v1/work-orders/teams").with(as(staff)))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/work-orders/teams").with(as(reporter)))
                .andExpect(status().isForbidden());
    }

    @Test
    void theUnitSeesTheReportBehindItsWorkButNotWhoSentIt() throws Exception {
        workOrderCommand(manager, wo, "assign",
                "{\"assigneeId\":\"%s\"}".formatted(staff.getId())).andExpect(status().isOk());

        for (AppUser user : new AppUser[] {manager, staff}) {
            mvc.perform(get("/api/v1/reports/" + report).with(as(user)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.description").value("Açık kablo"))
                    .andExpect(jsonPath("$.reporterId").doesNotExist())
                    .andExpect(jsonPath("$.context.reporterName").doesNotExist())
                    .andExpect(jsonPath("$.context.workOrder.id").value(wo));
        }
        mvc.perform(get("/api/v1/reports/" + report).with(as(reporter)))
                .andExpect(jsonPath("$.reporterId").value(reporter.getId().toString()));

        Unit other = createUnit();
        AppUser outsider = member(other, MemberRole.STAFF);
        mvc.perform(get("/api/v1/reports/" + report).with(as(outsider)))
                .andExpect(status().isNotFound());
    }
}
