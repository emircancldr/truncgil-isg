package com.truncgil.isg.identity.infrastructure;

import com.nimbusds.jose.jwk.RSAKey;
import com.truncgil.isg.identity.application.AccessTokenIssuer;
import com.truncgil.isg.identity.application.AuthSettings;
import com.truncgil.isg.identity.application.IssuedAccessToken;
import com.truncgil.isg.shared.infrastructure.security.JwtClaimNames;
import com.truncgil.isg.user.UserAuthorities;
import java.time.Clock;
import java.time.Instant;
import java.util.UUID;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Component;

/** Issues RS256 access tokens: subject is the user id, roles and permissions are claims. */
@Component
class JwtAccessTokenIssuer implements AccessTokenIssuer {

    private final JwtEncoder encoder;
    private final RSAKey signingKey;
    private final JwtProperties properties;
    private final AuthSettings settings;
    private final Clock clock;

    JwtAccessTokenIssuer(JwtEncoder encoder, RSAKey jwtSigningKey, JwtProperties properties,
            AuthSettings settings, Clock clock) {
        this.encoder = encoder;
        this.signingKey = jwtSigningKey;
        this.properties = properties;
        this.settings = settings;
        this.clock = clock;
    }

    @Override
    public IssuedAccessToken issue(UUID userId, UserAuthorities authorities,
            boolean passwordChangeRequired) {
        Instant now = clock.instant();
        Instant expiresAt = now.plus(settings.accessTokenTtl());
        JwtClaimsSet.Builder claims = JwtClaimsSet.builder()
                .id(UUID.randomUUID().toString())
                .issuer(properties.issuer())
                .subject(userId.toString())
                .issuedAt(now)
                .expiresAt(expiresAt)
                .claim(JwtClaimNames.ROLES, authorities.roles().stream().sorted().toList())
                .claim(JwtClaimNames.PERMISSIONS,
                        authorities.permissions().stream().sorted().toList());
        if (passwordChangeRequired) {
            claims.claim(JwtClaimNames.PASSWORD_CHANGE_REQUIRED, true);
        }
        JwsHeader header = JwsHeader.with(SignatureAlgorithm.RS256)
                .keyId(signingKey.getKeyID())
                .build();
        String token = encoder.encode(JwtEncoderParameters.from(header, claims.build()))
                .getTokenValue();
        return new IssuedAccessToken(token, expiresAt);
    }
}
