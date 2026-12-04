package com.truncgil.isg.testsupport;

import com.jayway.jsonpath.JsonPath;
import com.truncgil.isg.identity.application.AccessTokenIssuer;
import com.truncgil.isg.organization.domain.Unit;
import com.truncgil.isg.organization.domain.UnitRepository;
import com.truncgil.isg.organization.domain.UnitType;
import com.truncgil.isg.user.UserAccounts;
import com.truncgil.isg.user.domain.AppUser;
import com.truncgil.isg.user.domain.AppUserRepository;
import com.truncgil.isg.user.domain.RoleRepository;
import com.truncgil.isg.user.domain.UserRole;
import com.truncgil.isg.user.domain.UserRoleRepository;
import java.time.Instant;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

/**
 * Base class for API tests: creates users with roles and signs access tokens for them directly,
 * without going through login. Every value is unique so tests never collide in the shared
 * database.
 */
public abstract class ApiTestSupport {

    public static final String PASSWORD = "Dogru-Sifre-2026";

    @Autowired protected MockMvc mvc;
    @Autowired protected AppUserRepository users;
    @Autowired protected RoleRepository roles;
    @Autowired protected UserRoleRepository userRoles;
    @Autowired protected UnitRepository units;
    @Autowired protected PasswordEncoder passwordEncoder;
    @Autowired private AccessTokenIssuer tokenIssuer;
    @Autowired private UserAccounts accounts;

    protected AppUser createUser(String... roleCodes) {
        return createUser(false, roleCodes);
    }

    protected AppUser createUser(boolean mustChangePassword, String... roleCodes) {
        String employeeNo = unique("T");
        AppUser user = new AppUser(employeeNo, "Test Kullanıcı", passwordEncoder.encode(PASSWORD));
        user.updateContact(employeeNo.toLowerCase() + "@example.com", null, null);
        if (mustChangePassword) {
            user.requirePasswordChange();
        }
        users.save(user);
        for (String code : roleCodes) {
            userRoles.save(new UserRole(user, roles.findByCode(code).orElseThrow(), null,
                    Instant.now()));
        }
        return user;
    }

    /** Sends a freshly signed access token of the user, with the user's current permissions. */
    protected RequestPostProcessor as(AppUser user) {
        String token = tokenIssuer.issue(user.getId(), accounts.authorities(user.getId()), false)
                .value();
        return request -> {
            request.addHeader(HttpHeaders.AUTHORIZATION, "Bearer " + token);
            return request;
        };
    }

    protected Unit createUnit() {
        return units.save(new Unit(unique("U"), "Test Birimi", UnitType.UNIT));
    }

    protected static String unique(String prefix) {
        return prefix + "-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
    }

    protected static <T> T read(MvcResult result, String path) throws Exception {
        return JsonPath.read(result.getResponse().getContentAsString(), path);
    }
}
