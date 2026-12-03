package com.truncgil.isg.identity.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import com.jayway.jsonpath.JsonPath;
import com.truncgil.isg.user.domain.AppUser;
import com.truncgil.isg.user.domain.AppUserRepository;
import com.truncgil.isg.user.domain.RoleRepository;
import com.truncgil.isg.user.domain.UserRole;
import com.truncgil.isg.user.domain.UserRoleRepository;
import java.time.Instant;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

/**
 * Helpers for the auth API tests. Every test uses fresh users and its own client address, so
 * tests do not share lockout counters or rate limit buckets.
 */
abstract class AuthApiTestSupport {

    static final String PASSWORD = "Dogru-Sifre-2026";

    private static final AtomicInteger ADDRESSES = new AtomicInteger();

    @Autowired MockMvc mvc;
    @Autowired AppUserRepository users;
    @Autowired RoleRepository roles;
    @Autowired UserRoleRepository userRoles;
    @Autowired PasswordEncoder passwordEncoder;

    /** Client address for this test; requests made with it share one rate limit bucket. */
    final RequestPostProcessor client = newClientAddress();

    AppUser createUser(String... roleCodes) {
        return createUser(false, roleCodes);
    }

    AppUser createUser(boolean mustChangePassword, String... roleCodes) {
        String employeeNo = "T-" + UUID.randomUUID().toString().substring(0, 8);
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

    ResultActions login(String login, String password) throws Exception {
        return mvc.perform(post("/api/v1/auth/login").with(client)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"login\":\"%s\",\"password\":\"%s\"}".formatted(login, password)));
    }

    MvcResult loginOk(AppUser user) throws Exception {
        return login(user.getEmployeeNo(), PASSWORD).andReturn();
    }

    ResultActions refresh(String refreshToken) throws Exception {
        return mvc.perform(post("/api/v1/auth/refresh")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"refreshToken\":\"%s\"}".formatted(refreshToken)));
    }

    ResultActions me(String accessToken) throws Exception {
        return mvc.perform(get("/api/v1/me")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken));
    }

    static String read(MvcResult result, String path) throws Exception {
        return JsonPath.read(result.getResponse().getContentAsString(), path);
    }

    private static RequestPostProcessor newClientAddress() {
        int n = ADDRESSES.incrementAndGet();
        String address = "10.20.%d.%d".formatted(n / 250, n % 250 + 1);
        return request -> {
            request.setRemoteAddr(address);
            return request;
        };
    }
}
