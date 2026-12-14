package com.truncgil.isg.user.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.truncgil.isg.organization.domain.Unit;
import com.truncgil.isg.testsupport.ApiTestSupport;
import com.truncgil.isg.testsupport.IntegrationTest;
import com.truncgil.isg.user.domain.AppUser;
import java.time.Duration;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@IntegrationTest
class UserAdminIntegrationTest extends ApiTestSupport {

    private AppUser admin;

    @BeforeEach
    void setUp() {
        admin = createUser("EMPLOYEE", "SYSTEM_ADMIN");
    }

    @Test
    void createdUserGetsATemporaryPasswordThatMustBeChanged() throws Exception {
        String employeeNo = unique("N");
        MvcResult created = send(post("/api/v1/admin/users"), """
                {"employeeNo":"%s","fullName":"Zeynep Demir","email":"%s@example.com",
                 "jobTitle":"İSG Uzmanı","roles":["OHS_SPECIALIST"]}"""
                .formatted(employeeNo, employeeNo.toLowerCase()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.roles").value(contains("EMPLOYEE", "OHS_SPECIALIST")))
                .andExpect(jsonPath("$.user.mustChangePassword").value(true))
                .andReturn();
        String password = read(created, "$.temporaryPassword");

        login(employeeNo, password)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.passwordChangeRequired").value(true));
        send(post("/api/v1/admin/users"), """
                {"employeeNo":"%s","fullName":"Kopya"}""".formatted(employeeNo))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("EMPLOYEE_NO_ALREADY_USED"));
        send(post("/api/v1/admin/users"), """
                {"employeeNo":"%s","fullName":"Birim","roles":["UNIT_MANAGER"]}"""
                .formatted(unique("N")))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("ROLE_NOT_ASSIGNABLE"));
    }

    @Test
    void searchFiltersByTextRoleAndUnit() throws Exception {
        Unit unit = createUnit();
        AppUser specialist = createUser("EMPLOYEE", "OHS_SPECIALIST");
        send(put("/api/v1/admin/users/" + specialist.getId() + "/units/" + unit.getId()),
                "{\"memberRole\":\"MANAGER\",\"title\":\"Şef\"}")
                .andExpect(jsonPath("$.units[0].unitCode").value(unit.getCode()))
                .andExpect(jsonPath("$.units[0].memberRole").value("MANAGER"));

        mvc.perform(get("/api/v1/admin/users").param("unitId", unit.getId().toString())
                        .param("roleCode", "OHS_SPECIALIST")
                        .param("q", specialist.getEmployeeNo().toLowerCase()).with(as(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(specialist.getId().toString()));

        send(delete("/api/v1/admin/users/" + specialist.getId() + "/units/" + unit.getId()), "")
                .andExpect(jsonPath("$.units").isEmpty());
    }

    @Test
    void usersWhoNeverSignedInComeLastInEitherOrder() throws Exception {
        Unit unit = createUnit();
        AppUser never = createUser("EMPLOYEE");
        AppUser signedIn = createUser("EMPLOYEE");
        login(signedIn.getEmployeeNo(), PASSWORD).andExpect(status().isOk());
        for (AppUser user : List.of(never, signedIn)) {
            send(put("/api/v1/admin/users/" + user.getId() + "/units/" + unit.getId()),
                    "{\"memberRole\":\"STAFF\"}").andExpect(status().isOk());
        }
        for (String order : List.of("asc", "desc")) {
            mvc.perform(get("/api/v1/admin/users").param("unitId", unit.getId().toString())
                            .param("sort", "lastLoginAt," + order).with(as(admin)))
                    .andExpect(jsonPath("$.content[*].id").value(contains(
                            signedIn.getId().toString(), never.getId().toString())));
        }
    }

    @Test
    void unitRolesAreFoundThroughTheMembershipInThatUnit() throws Exception {
        Unit managed = createUnit();
        Unit joined = createUnit();
        AppUser user = createUser("EMPLOYEE");
        String memberships = "/api/v1/admin/users/" + user.getId() + "/units/";
        send(put(memberships + managed.getId()), "{\"memberRole\":\"MANAGER\"}");
        send(put(memberships + joined.getId()), "{\"memberRole\":\"STAFF\"}");

        assertFound(user, "UNIT_MANAGER", null, 1);
        assertFound(user, "UNIT_MANAGER", managed, 1);
        assertFound(user, "UNIT_MANAGER", joined, 0);
        assertFound(user, "UNIT_STAFF", joined, 1);
        assertFound(user, "OHS_SPECIALIST", null, 0);
    }

    private void assertFound(AppUser user, String roleCode, Unit unit, int count)
            throws Exception {
        var request = get("/api/v1/admin/users").param("roleCode", roleCode)
                .param("q", user.getEmployeeNo());
        if (unit != null) {
            request.param("unitId", unit.getId().toString());
        }
        mvc.perform(request.with(as(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(count));
    }

    @Test
    void resetPasswordAndDeactivationEndAllSessions() throws Exception {
        AppUser user = createUser("EMPLOYEE");
        String refreshToken = read(login(user.getEmployeeNo(), PASSWORD).andReturn(),
                "$.refreshToken");

        String temporary = read(send(post("/api/v1/admin/users/" + user.getId()
                + "/reset-password"), "").andExpect(status().isOk()).andReturn(),
                "$.temporaryPassword");

        awaitRefreshRejected(refreshToken);
        login(user.getEmployeeNo(), PASSWORD).andExpect(status().isUnauthorized());
        String second = read(login(user.getEmployeeNo(), temporary)
                .andExpect(jsonPath("$.passwordChangeRequired").value(true)).andReturn(),
                "$.refreshToken");

        Integer version = read(mvc.perform(get("/api/v1/admin/users/" + user.getId())
                .with(as(admin))).andReturn(), "$.version");
        send(post("/api/v1/admin/users/" + user.getId() + "/deactivate")
                .header(HttpHeaders.IF_MATCH, "\"" + version + "\""), "")
                .andExpect(jsonPath("$.status").value("INACTIVE"));
        awaitRefreshRejected(second);
        login(user.getEmployeeNo(), temporary)
                .andExpect(jsonPath("$.code").value("ACCOUNT_DISABLED"));
    }

    @Test
    void administratorsCannotLockThemselvesOut() throws Exception {
        send(post("/api/v1/admin/users/" + admin.getId() + "/deactivate")
                .header(HttpHeaders.IF_MATCH, "\"0\""), "")
                .andExpect(jsonPath("$.code").value("CANNOT_CHANGE_OWN_ACCESS"));
        send(put("/api/v1/admin/users/" + admin.getId() + "/roles"), "{\"roles\":[]}")
                .andExpect(jsonPath("$.code").value("CANNOT_CHANGE_OWN_ACCESS"));
    }

    @Test
    void rolesAreReplacedButEmployeeIsKept() throws Exception {
        AppUser user = createUser("EMPLOYEE", "EXECUTIVE");

        send(put("/api/v1/admin/users/" + user.getId() + "/roles"),
                "{\"roles\":[\"OHS_SPECIALIST\"]}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.roles").value(contains("EMPLOYEE", "OHS_SPECIALIST")));
    }

    @Test
    void bulkAssignByFilterAndByIds() throws Exception {
        Unit source = createUnit();
        Unit target = createUnit();
        AppUser first = createUser("EMPLOYEE");
        AppUser second = createUser("EMPLOYEE");
        for (AppUser user : new AppUser[] {first, second}) {
            send(put("/api/v1/admin/users/" + user.getId() + "/units/" + source.getId()),
                    "{\"memberRole\":\"STAFF\"}");
        }

        send(post("/api/v1/admin/users/bulk-assign"), """
                {"filter":{"unitId":"%s"},"addRoles":["EXECUTIVE"],
                 "unit":{"unitId":"%s","memberRole":"MANAGER"}}""".formatted(source.getId(),
                target.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.affectedUsers").value(2));
        mvc.perform(get("/api/v1/admin/users/" + second.getId()).with(as(admin)))
                .andExpect(jsonPath("$.roles").value(hasItem("EXECUTIVE")))
                .andExpect(jsonPath("$.units[*].unitId").value(containsInAnyOrder(
                        source.getId().toString(), target.getId().toString())));

        mvc.perform(get("/api/v1/admin/audit-logs").with(as(admin))
                        .param("actorId", admin.getId().toString())
                        .param("action", "USERS_BULK_ASSIGNED"))
                .andExpect(jsonPath("$.items[0].after.unit.unitName").value(target.getName()))
                .andExpect(jsonPath("$.items[0].after.userIds.length()").value(2));

        send(post("/api/v1/admin/users/bulk-assign"), """
                {"userIds":["%s"],"removeRoles":["EXECUTIVE"]}""".formatted(first.getId()))
                .andExpect(jsonPath("$.affectedUsers").value(1));
        assertThat(roles.findCodesByUserId(first.getId())).containsExactly("EMPLOYEE");
        send(post("/api/v1/admin/users/bulk-assign"), "{\"userIds\":[\"%s\"]}"
                .formatted(first.getId()))
                .andExpect(jsonPath("$.code").value("NOTHING_TO_ASSIGN"));
    }

    @Test
    void customRolesAreEditableAndSystemRolesAreNot() throws Exception {
        String code = unique("ROLE").replace("-", "_");
        MvcResult created = send(post("/api/v1/admin/roles"), """
                {"code":"%s","name":"Vardiya Amiri","permissions":["report.create","workorder.read.unit"]}"""
                .formatted(code))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.system").value(false))
                .andReturn();
        String id = read(created, "$.id");

        send(put("/api/v1/admin/roles/" + id).header(HttpHeaders.IF_MATCH, "\"0\""), """
                {"name":"Vardiya Sorumlusu","permissions":["report.create"]}""")
                .andExpect(jsonPath("$.permissions").value(contains("report.create")));
        send(post("/api/v1/admin/roles"), """
                {"code":"%s_X","name":"Hatalı","permissions":["no.such"]}""".formatted(code))
                .andExpect(jsonPath("$.code").value("UNKNOWN_PERMISSION"));
        String systemRole = roles.findByCode("EMPLOYEE").orElseThrow().getId().toString();
        Integer version = roles.findByCode("EMPLOYEE").orElseThrow().getVersion();
        send(put("/api/v1/admin/roles/" + systemRole)
                .header(HttpHeaders.IF_MATCH, "\"" + version + "\""), """
                {"name":"Değişmez","permissions":[]}""")
                .andExpect(jsonPath("$.code").value("SYSTEM_ROLE_READ_ONLY"));
        mvc.perform(get("/api/v1/admin/permissions").with(as(admin)))
                .andExpect(jsonPath("$[*].code").value(hasItem("audit.read")));
    }

    /** Only the two built-in unit roles come from memberships; the prefix alone means nothing. */
    @Test
    void aCustomRoleNamedLikeAUnitRoleCanBeGranted() throws Exception {
        String code = unique("UNIT_LEAD").replace("-", "_");
        send(post("/api/v1/admin/roles"), """
                {"code":"%s","name":"Birim Lideri","permissions":["report.create"]}""".formatted(code))
                .andExpect(status().isCreated());
        send(post("/api/v1/admin/users"), """
                {"employeeNo":"%s","fullName":"Lider","roles":["%s"]}""".formatted(unique("N"), code))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.roles").value(hasItem(code)));
    }

    private void awaitRefreshRejected(String refreshToken) {
        await().atMost(Duration.ofSeconds(5)).untilAsserted(() ->
                mvc.perform(post("/api/v1/auth/refresh").contentType(MediaType.APPLICATION_JSON)
                                .content("{\"refreshToken\":\"" + refreshToken + "\"}"))
                        .andExpect(status().isUnauthorized()));
    }

    private ResultActions login(String login, String password) throws Exception {
        return mvc.perform(post("/api/v1/auth/login")
                .with(r -> {
                    r.setRemoteAddr("10.30.0." + (Math.abs(login.hashCode()) % 250 + 1));
                    return r;
                })
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"login\":\"%s\",\"password\":\"%s\"}".formatted(login, password)));
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String body)
            throws Exception {
        return mvc.perform(request.with(as(admin))
                .contentType(MediaType.APPLICATION_JSON).content(body.isEmpty() ? "{}" : body));
    }
}
