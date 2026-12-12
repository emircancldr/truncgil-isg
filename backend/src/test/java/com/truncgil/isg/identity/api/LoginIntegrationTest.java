package com.truncgil.isg.identity.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItems;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.truncgil.isg.organization.domain.Unit;
import com.truncgil.isg.organization.domain.UnitRepository;
import com.truncgil.isg.organization.domain.UnitType;
import com.truncgil.isg.testsupport.IntegrationTest;
import com.truncgil.isg.user.domain.AppUser;
import com.truncgil.isg.user.domain.MemberRole;
import com.truncgil.isg.user.domain.UnitMember;
import com.truncgil.isg.user.domain.UnitMemberRepository;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.web.servlet.MvcResult;

@IntegrationTest
class LoginIntegrationTest extends AuthApiTestSupport {

    @Autowired private JwtDecoder jwtDecoder;
    @Autowired private UnitRepository units;
    @Autowired private UnitMemberRepository unitMembers;

    @Test
    void loginWithEmployeeNoReturnsTokensThatOpenTheProfile() throws Exception {
        AppUser user = createUser("EMPLOYEE");

        MvcResult result = login(user.getEmployeeNo(), PASSWORD)
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL,
                        org.hamcrest.Matchers.containsString("no-store")))
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.expiresIn").value(900))
                .andExpect(jsonPath("$.refreshExpiresIn").value(1_209_600))
                .andExpect(jsonPath("$.passwordChangeRequired").value(false))
                .andReturn();

        me(read(result, "$.accessToken"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(user.getId().toString()))
                .andExpect(jsonPath("$.employeeNo").value(user.getEmployeeNo()))
                .andExpect(jsonPath("$.roles").value(hasItems("EMPLOYEE")))
                .andExpect(jsonPath("$.permissions").value(hasItems("report.create")));
    }

    @Test
    void privacyNoticeIsAcceptedOnceAndTheFirstTimeIsKept() throws Exception {
        AppUser user = createUser("EMPLOYEE");
        String token = read(loginOk(user), "$.accessToken");
        me(token).andExpect(jsonPath("$.kvkkConsentRequired").value(true));

        mvc.perform(post("/api/v1/me/kvkk-consent")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isNoContent());
        Instant first = users.findById(user.getId()).orElseThrow().getKvkkConsentAt();
        mvc.perform(post("/api/v1/me/kvkk-consent")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isNoContent());

        me(token).andExpect(jsonPath("$.kvkkConsentRequired").value(false));
        assertThat(first).isNotNull();
        assertThat(users.findById(user.getId()).orElseThrow().getKvkkConsentAt())
                .isEqualTo(first);
        mvc.perform(post("/api/v1/me/kvkk-consent")).andExpect(status().isUnauthorized());
    }

    @Test
    void accessTokenIsSignedWithTheKeyPublishedInTheJwks() throws Exception {
        AppUser user = createUser("EMPLOYEE");
        String accessToken = read(loginOk(user), "$.accessToken");

        MvcResult jwks = mvc.perform(get("/.well-known/jwks.json"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.keys[0].kty").value("RSA"))
                .andExpect(jsonPath("$.keys[0].alg").value("RS256"))
                .andExpect(jsonPath("$.keys[0].use").value("sig"))
                .andExpect(jsonPath("$.keys[0].d").doesNotExist())
                .andExpect(jsonPath("$.keys[0].p").doesNotExist())
                .andReturn();

        Jwt jwt = jwtDecoder.decode(accessToken);
        assertThat(jwt.getHeaders()).containsEntry("kid", read(jwks, "$.keys[0].kid"));
        assertThat(jwt.getSubject()).isEqualTo(user.getId().toString());
        assertThat(jwt.getClaimAsString("iss")).isEqualTo("truncgil-isg");
        assertThat(jwt.getClaimAsStringList("perms")).contains("report.create", "report.read.own");
        assertThat(jwt.hasClaim("pwd_change")).isFalse();
    }

    @Test
    void unitMembershipAddsTheUnitRolePermissions() throws Exception {
        AppUser user = createUser("EMPLOYEE");
        Unit unit = units.save(new Unit("U-" + UUID.randomUUID().toString().substring(0, 8),
                "Elektrik Bakım", UnitType.UNIT));
        unitMembers.save(new UnitMember(unit.getId(), user, MemberRole.MANAGER, "Şef",
                Instant.now()));

        Jwt jwt = jwtDecoder.decode(read(loginOk(user), "$.accessToken"));

        assertThat(jwt.getClaimAsStringList("roles")).containsExactly("EMPLOYEE", "UNIT_MANAGER");
        assertThat(jwt.getClaimAsStringList("perms"))
                .contains("workorder.assign", "workorder.read.unit", "analytics.read.unit")
                .doesNotContain("report.review", "admin.users");
    }

    @Test
    void profileNamesTheUnitsOfTheUser() throws Exception {
        AppUser user = createUser("EMPLOYEE");
        Unit unit = units.save(new Unit("U-" + UUID.randomUUID().toString().substring(0, 8),
                "Elektrik Bakım", UnitType.UNIT));
        unitMembers.save(new UnitMember(unit.getId(), user, MemberRole.MANAGER, "Şef",
                Instant.now()));

        me(read(loginOk(user), "$.accessToken"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.units[0].unitId").value(unit.getId().toString()))
                .andExpect(jsonPath("$.units[0].unitCode").value(unit.getCode()))
                .andExpect(jsonPath("$.units[0].unitName").value("Elektrik Bakım"))
                .andExpect(jsonPath("$.units[0].memberRole").value("MANAGER"))
                .andExpect(jsonPath("$.units[0].title").value("Şef"));
    }

    @Test
    void loginWithEmailIgnoresLetterCase() throws Exception {
        AppUser user = createUser("EMPLOYEE");

        login(user.getEmail().toUpperCase(), PASSWORD).andExpect(status().isOk());
    }

    @Test
    void wrongPasswordAndUnknownLoginGetTheSameAnswer() throws Exception {
        AppUser user = createUser("EMPLOYEE");

        login(user.getEmployeeNo(), "Yanlis-Sifre-2026")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"))
                .andExpect(jsonPath("$.traceId").exists());
        login("no-such-user", PASSWORD)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));
    }

    @Test
    void fiveWrongPasswordsLockTheAccountEvenForTheRightPassword() throws Exception {
        AppUser user = createUser("EMPLOYEE");
        for (int i = 1; i <= 4; i++) {
            login(user.getEmployeeNo(), "Yanlis-Sifre-2026")
                    .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));
        }

        login(user.getEmployeeNo(), "Yanlis-Sifre-2026")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("ACCOUNT_LOCKED"));
        login(user.getEmployeeNo(), PASSWORD)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("ACCOUNT_LOCKED"));

        AppUser stored = users.findById(user.getId()).orElseThrow();
        assertThat(stored.getLockedUntil()).isAfter(Instant.now().plusSeconds(14 * 60));
    }

    @Test
    void successfulLoginResetsTheFailedAttemptCount() throws Exception {
        AppUser user = createUser("EMPLOYEE");
        for (int i = 1; i <= 4; i++) {
            login(user.getEmployeeNo(), "Yanlis-Sifre-2026");
        }
        login(user.getEmployeeNo(), PASSWORD).andExpect(status().isOk());

        login(user.getEmployeeNo(), "Yanlis-Sifre-2026")
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));
    }

    @Test
    void deactivatedUserCannotLogIn() throws Exception {
        AppUser user = createUser("EMPLOYEE");
        AppUser stored = users.findById(user.getId()).orElseThrow();
        stored.deactivate();
        users.save(stored);

        login(user.getEmployeeNo(), PASSWORD)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("ACCOUNT_DISABLED"));
    }

    @Test
    void eleventhLoginWithinAMinuteFromOneAddressIsRateLimited() throws Exception {
        for (int i = 1; i <= 10; i++) {
            login("no-such-user", PASSWORD).andExpect(status().isUnauthorized());
        }

        login("no-such-user", PASSWORD)
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists(HttpHeaders.RETRY_AFTER))
                .andExpect(jsonPath("$.code").value("RATE_LIMITED"));
    }

    @Test
    void invalidRequestBodyIsRejected() throws Exception {
        login("", "").andExpect(status().isBadRequest());
    }

    @Test
    void protectedEndpointsRejectMissingAndTamperedTokens() throws Exception {
        AppUser user = createUser("EMPLOYEE");
        AppUser other = createUser("EMPLOYEE");
        String token = read(loginOk(user), "$.accessToken");
        String otherToken = read(loginOk(other), "$.accessToken");
        // Header and signature of one token with the payload of another.
        String[] parts = token.split("\\.");
        String tampered = parts[0] + "." + otherToken.split("\\.")[1] + "." + parts[2];

        mvc.perform(get("/api/v1/me")).andExpect(status().isUnauthorized());
        me("not-a-jwt").andExpect(status().isUnauthorized());
        me(tampered).andExpect(status().isUnauthorized());
    }
}
