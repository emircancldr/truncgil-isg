package com.truncgil.isg.shared.infrastructure.security;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;

/**
 * Maps token claims to authorities: each permission as is ({@code report.create}) and each role
 * with the {@code ROLE_} prefix. A user who must change the initial password gets no authority,
 * so only endpoints that merely require a login (profile, password change) stay reachable.
 */
class JwtAuthoritiesConverter implements Converter<Jwt, Collection<GrantedAuthority>> {

    @Override
    public Collection<GrantedAuthority> convert(Jwt jwt) {
        if (Boolean.TRUE.equals(jwt.getClaimAsBoolean(JwtClaimNames.PASSWORD_CHANGE_REQUIRED))) {
            return List.of();
        }
        List<GrantedAuthority> authorities = new ArrayList<>();
        claim(jwt, JwtClaimNames.PERMISSIONS)
                .forEach(p -> authorities.add(new SimpleGrantedAuthority(p)));
        claim(jwt, JwtClaimNames.ROLES)
                .forEach(r -> authorities.add(new SimpleGrantedAuthority("ROLE_" + r)));
        return authorities;
    }

    private static List<String> claim(Jwt jwt, String name) {
        List<String> values = jwt.getClaimAsStringList(name);
        return values == null ? List.of() : values;
    }
}
