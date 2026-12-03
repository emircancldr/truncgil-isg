package com.truncgil.isg.shared.infrastructure.security;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;

class JwtAuthoritiesConverterTest {

    private final JwtAuthoritiesConverter converter = new JwtAuthoritiesConverter();

    @Test
    void mapsPermissionsAsIsAndRolesWithPrefix() {
        Jwt jwt = jwt(false);

        assertThat(converter.convert(jwt)).extracting(GrantedAuthority::getAuthority)
                .containsExactlyInAnyOrder("report.create", "workorder.assign",
                        "ROLE_EMPLOYEE", "ROLE_UNIT_MANAGER");
    }

    @Test
    void grantsNothingWhileThePasswordMustBeChanged() {
        assertThat(converter.convert(jwt(true))).isEmpty();
    }

    private static Jwt jwt(boolean passwordChangeRequired) {
        Jwt.Builder builder = Jwt.withTokenValue("token")
                .header("alg", "RS256")
                .subject("0193a3c0-0000-7000-8000-000000000000")
                .issuedAt(Instant.now())
                .claim(JwtClaimNames.ROLES, List.of("EMPLOYEE", "UNIT_MANAGER"))
                .claim(JwtClaimNames.PERMISSIONS, List.of("report.create", "workorder.assign"));
        if (passwordChangeRequired) {
            builder.claim(JwtClaimNames.PASSWORD_CHANGE_REQUIRED, true);
        }
        return builder.build();
    }
}
