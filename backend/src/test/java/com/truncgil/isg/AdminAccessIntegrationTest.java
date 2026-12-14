package com.truncgil.isg;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.truncgil.isg.testsupport.ApiTestSupport;
import com.truncgil.isg.testsupport.IntegrationTest;
import com.truncgil.isg.user.domain.AppUser;
import com.truncgil.isg.user.domain.PermissionRepository;
import com.truncgil.isg.user.domain.Role;
import com.truncgil.isg.user.domain.UserRole;
import java.time.Instant;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;

/** Every admin endpoint rejects anonymous callers (401) and users without admin rights (403). */
@IntegrationTest
class AdminAccessIntegrationTest extends ApiTestSupport {

    private static final String ID = "01900000-0000-7000-8000-000000000001";

    @Autowired private PermissionRepository permissions;

    static Stream<Arguments> adminEndpoints() {
        return Stream.of(
                endpoint("GET", "/api/v1/admin/sites"),
                endpoint("POST", "/api/v1/admin/sites"),
                endpoint("GET", "/api/v1/admin/sites/" + ID),
                endpoint("PUT", "/api/v1/admin/sites/" + ID),
                endpoint("POST", "/api/v1/admin/sites/" + ID + "/deactivate"),
                endpoint("GET", "/api/v1/admin/locations?siteId=" + ID),
                endpoint("POST", "/api/v1/admin/locations"),
                endpoint("GET", "/api/v1/admin/locations/" + ID),
                endpoint("PUT", "/api/v1/admin/locations/" + ID),
                endpoint("POST", "/api/v1/admin/locations/" + ID + "/deactivate"),
                endpoint("GET", "/api/v1/admin/units"),
                endpoint("POST", "/api/v1/admin/units"),
                endpoint("GET", "/api/v1/admin/units/" + ID),
                endpoint("PUT", "/api/v1/admin/units/" + ID),
                endpoint("POST", "/api/v1/admin/units/" + ID + "/deactivate"),
                endpoint("GET", "/api/v1/admin/categories"),
                endpoint("POST", "/api/v1/admin/categories"),
                endpoint("GET", "/api/v1/admin/categories/" + ID),
                endpoint("PUT", "/api/v1/admin/categories/" + ID),
                endpoint("POST", "/api/v1/admin/categories/" + ID + "/deactivate"),
                endpoint("GET", "/api/v1/admin/equipment"),
                endpoint("POST", "/api/v1/admin/equipment"),
                endpoint("GET", "/api/v1/admin/equipment/" + ID),
                endpoint("PUT", "/api/v1/admin/equipment/" + ID),
                endpoint("POST", "/api/v1/admin/equipment/" + ID + "/deactivate"),
                endpoint("GET", "/api/v1/admin/roles"),
                endpoint("POST", "/api/v1/admin/roles"),
                endpoint("GET", "/api/v1/admin/roles/" + ID),
                endpoint("PUT", "/api/v1/admin/roles/" + ID),
                endpoint("GET", "/api/v1/admin/permissions"),
                endpoint("GET", "/api/v1/admin/users"),
                endpoint("POST", "/api/v1/admin/users"),
                endpoint("GET", "/api/v1/admin/users/" + ID),
                endpoint("PUT", "/api/v1/admin/users/" + ID),
                endpoint("POST", "/api/v1/admin/users/" + ID + "/deactivate"),
                endpoint("POST", "/api/v1/admin/users/" + ID + "/activate"),
                endpoint("POST", "/api/v1/admin/users/" + ID + "/reset-password"),
                endpoint("PUT", "/api/v1/admin/users/" + ID + "/roles"),
                endpoint("PUT", "/api/v1/admin/users/" + ID + "/units/" + ID),
                endpoint("DELETE", "/api/v1/admin/users/" + ID + "/units/" + ID),
                endpoint("POST", "/api/v1/admin/users/bulk-assign"),
                endpoint("POST", "/api/v1/admin/users/import"),
                endpoint("POST", "/api/v1/admin/users/import/preview"),
                endpoint("GET", "/api/v1/admin/users/import/template.xlsx"),
                endpoint("GET", "/api/v1/admin/users/import/" + ID),
                endpoint("GET", "/api/v1/admin/users/import/" + ID + "/errors.csv"));
    }

    @ParameterizedTest(name = "{0} {1}")
    @MethodSource("adminEndpoints")
    void anonymousCallersAreUnauthorized(String method, String path) throws Exception {
        mvc.perform(request(HttpMethod.valueOf(method), path)
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized());
    }

    @ParameterizedTest(name = "{0} {1}")
    @MethodSource("adminEndpoints")
    void usersWithoutAdminPermissionsAreForbidden(String method, String path) throws Exception {
        AppUser employee = createUser("EMPLOYEE", "OHS_SPECIALIST", "EXECUTIVE");

        mvc.perform(request(HttpMethod.valueOf(method), path).with(as(employee))
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));
    }

    @Test
    void eachAdminAreaNeedsItsOwnPermission() throws Exception {
        Role organizationAdmin = new Role(unique("ORG").replace("-", "_"), "Tesis Yöneticisi",
                false);
        organizationAdmin.grant(permissions.findByCode("admin.organization").orElseThrow());
        roles.save(organizationAdmin);
        AppUser user = createUser("EMPLOYEE");
        userRoles.save(new UserRole(user, organizationAdmin, null, Instant.now()));

        mvc.perform(get("/api/v1/admin/units").with(as(user))).andExpect(status().isOk());
        mvc.perform(get("/api/v1/admin/users").with(as(user)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));
        mvc.perform(get("/api/v1/admin/roles").with(as(user))).andExpect(status().isForbidden());
    }

    private static Arguments endpoint(String method, String path) {
        return Arguments.of(method, path);
    }
}
