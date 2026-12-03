package com.truncgil.isg.identity.application;

import com.truncgil.isg.identity.domain.RefreshToken;
import com.truncgil.isg.identity.domain.RefreshTokenRepository;
import com.truncgil.isg.user.UserAccounts;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Issues an access token together with a new refresh token. Refresh tokens are 256-bit random
 * values; only their SHA-256 hash is stored.
 */
@Service
class TokenService {

    private static final int TOKEN_BYTES = 32;

    private final SecureRandom random = new SecureRandom();
    private final RefreshTokenRepository refreshTokens;
    private final AccessTokenIssuer accessTokens;
    private final UserAccounts accounts;
    private final AuthSettings settings;
    private final Clock clock;

    TokenService(RefreshTokenRepository refreshTokens, AccessTokenIssuer accessTokens,
            UserAccounts accounts, AuthSettings settings, Clock clock) {
        this.refreshTokens = refreshTokens;
        this.accessTokens = accessTokens;
        this.accounts = accounts;
        this.settings = settings;
        this.clock = clock;
    }

    @Transactional
    public TokenPair issue(UUID userId, UUID familyId, boolean passwordChangeRequired) {
        String rawToken = newRawToken();
        RefreshToken refreshToken = refreshTokens.save(RefreshToken.issue(userId, familyId,
                hash(rawToken), clock.instant(), settings.refreshTokenTtl()));
        IssuedAccessToken accessToken = accessTokens.issue(userId, accounts.authorities(userId),
                passwordChangeRequired);
        return new TokenPair(accessToken.value(), settings.accessTokenTtl().toSeconds(),
                rawToken, settings.refreshTokenTtl().toSeconds(), passwordChangeRequired,
                refreshToken.getId());
    }

    static String hash(String rawToken) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(rawToken.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 is not available", ex);
        }
    }

    private String newRawToken() {
        byte[] bytes = new byte[TOKEN_BYTES];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
