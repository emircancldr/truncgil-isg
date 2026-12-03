package com.truncgil.isg.identity.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.truncgil.isg.testsupport.IntegrationTest;
import com.truncgil.isg.user.domain.AppUser;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class SessionIntegrationTest extends AuthApiTestSupport {

    private static final String NEW_PASSWORD = "Yeni-Guclu-Sifre-1";

    @Autowired private JwtDecoder jwtDecoder;

    @Test
    void refreshRotatesTheRefreshToken() throws Exception {
        AppUser user = createUser("EMPLOYEE");
        String first = read(loginOk(user), "$.refreshToken");

        MvcResult refreshed = refresh(first).andExpect(status().isOk()).andReturn();

        String second = read(refreshed, "$.refreshToken");
        assertThat(second).isNotEqualTo(first);
        me(read(refreshed, "$.accessToken")).andExpect(status().isOk());
    }

    @Test
    void reusingARefreshTokenRevokesTheWholeFamily() throws Exception {
        AppUser user = createUser("EMPLOYEE");
        String stolen = read(loginOk(user), "$.refreshToken");
        String current = read(refresh(stolen).andReturn(), "$.refreshToken");

        refresh(stolen)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_REFRESH_TOKEN"));
        refresh(current)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_REFRESH_TOKEN"));
    }

    @Test
    void reuseDoesNotEndOtherSessionsOfTheUser() throws Exception {
        AppUser user = createUser("EMPLOYEE");
        String stolen = read(loginOk(user), "$.refreshToken");
        String otherDevice = read(loginOk(user), "$.refreshToken");
        refresh(stolen);

        refresh(stolen).andExpect(status().isUnauthorized());

        refresh(otherDevice).andExpect(status().isOk());
    }

    @Test
    void refreshIgnoresAnExpiredAccessTokenInTheHeader() throws Exception {
        AppUser user = createUser("EMPLOYEE");
        String refreshToken = read(loginOk(user), "$.refreshToken");

        mvc.perform(post("/api/v1/auth/refresh")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer expired.or.invalid")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"%s\"}".formatted(refreshToken)))
                .andExpect(status().isOk());
    }

    @Test
    void unknownRefreshTokenIsRejected() throws Exception {
        refresh("does-not-exist")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_REFRESH_TOKEN"));
    }

    @Test
    void logoutEndsOnlyThatSession() throws Exception {
        AppUser user = createUser("EMPLOYEE");
        String phone = read(loginOk(user), "$.refreshToken");
        String browser = read(loginOk(user), "$.refreshToken");

        logout(phone).andExpect(status().isNoContent());

        refresh(phone).andExpect(status().isUnauthorized());
        refresh(browser).andExpect(status().isOk());
        logout("does-not-exist").andExpect(status().isNoContent());
    }

    @Test
    void deactivatedUserCannotRefresh() throws Exception {
        AppUser user = createUser("EMPLOYEE");
        String refreshToken = read(loginOk(user), "$.refreshToken");
        AppUser stored = users.findById(user.getId()).orElseThrow();
        stored.deactivate();
        users.save(stored);

        refresh(refreshToken).andExpect(status().isUnauthorized());
    }

    @Test
    void initialPasswordMustBeChangedBeforeTheTokenCarriesPermissions() throws Exception {
        AppUser user = createUser(true, "EMPLOYEE");
        MvcResult first = login(user.getEmployeeNo(), PASSWORD)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.passwordChangeRequired").value(true))
                .andReturn();
        String accessToken = read(first, "$.accessToken");
        assertThat(jwtDecoder.decode(accessToken).getClaimAsBoolean("pwd_change")).isTrue();
        me(accessToken).andExpect(jsonPath("$.passwordChangeRequired").value(true));

        MvcResult changed = changePassword(accessToken, PASSWORD, NEW_PASSWORD)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.passwordChangeRequired").value(false))
                .andReturn();

        Jwt jwt = jwtDecoder.decode(read(changed, "$.accessToken"));
        assertThat(jwt.hasClaim("pwd_change")).isFalse();
        assertThat(jwt.getClaimAsStringList("perms")).contains("report.create");
        refresh(read(first, "$.refreshToken")).andExpect(status().isUnauthorized());
        login(user.getEmployeeNo(), PASSWORD).andExpect(status().isUnauthorized());
        login(user.getEmployeeNo(), NEW_PASSWORD).andExpect(status().isOk());
    }

    @Test
    void passwordChangeEndsEverySessionAndStartsANewOne() throws Exception {
        AppUser user = createUser("EMPLOYEE");
        MvcResult phone = loginOk(user);
        String browser = read(loginOk(user), "$.refreshToken");

        MvcResult changed = changePassword(read(phone, "$.accessToken"), PASSWORD, NEW_PASSWORD)
                .andExpect(status().isOk())
                .andReturn();

        refresh(browser).andExpect(status().isUnauthorized());
        refresh(read(phone, "$.refreshToken")).andExpect(status().isUnauthorized());
        refresh(read(changed, "$.refreshToken")).andExpect(status().isOk());
    }

    @Test
    void passwordChangeChecksCurrentPasswordAndPolicy() throws Exception {
        AppUser user = createUser("EMPLOYEE");
        String accessToken = read(loginOk(user), "$.accessToken");

        changePassword(accessToken, "Yanlis-Sifre-2026", NEW_PASSWORD)
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("INVALID_CURRENT_PASSWORD"));
        changePassword(accessToken, PASSWORD, "kisa")
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("PASSWORD_TOO_SHORT"));
        changePassword(accessToken, PASSWORD, PASSWORD)
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("PASSWORD_UNCHANGED"));
        assertThat(users.findById(user.getId()).orElseThrow().getFailedLoginCount())
                .isEqualTo((short) 1);
    }

    @Test
    void passwordChangeNeedsAnAccessToken() throws Exception {
        mvc.perform(post("/api/v1/auth/password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"a\",\"newPassword\":\"b\"}"))
                .andExpect(status().isUnauthorized());
    }

    private ResultActions logout(String refreshToken) throws Exception {
        return mvc.perform(post("/api/v1/auth/logout")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"refreshToken\":\"%s\"}".formatted(refreshToken)));
    }

    private ResultActions changePassword(String accessToken, String current, String next)
            throws Exception {
        return mvc.perform(post("/api/v1/auth/password")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"currentPassword\":\"%s\",\"newPassword\":\"%s\"}"
                        .formatted(current, next)));
    }
}
