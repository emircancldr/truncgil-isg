package com.truncgil.isg.identity.application;

import com.truncgil.isg.identity.domain.PasswordPolicy;
import com.truncgil.isg.identity.domain.RefreshToken;
import com.truncgil.isg.identity.domain.RefreshTokenRepository;
import com.truncgil.isg.shared.domain.BusinessRuleException;
import com.truncgil.isg.shared.domain.NotFoundException;
import com.truncgil.isg.shared.domain.UnauthorizedException;
import com.truncgil.isg.user.LoginAccount;
import com.truncgil.isg.user.UserAccounts;
import java.time.Clock;
import java.time.Instant;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Refresh token rotation with reuse detection, logout and password change. Errors do not roll
 * back the transaction, so a revoked family or a counted failed attempt is kept.
 */
@Service
public class SessionService {

    private static final Logger LOG = LoggerFactory.getLogger(SessionService.class);

    private final RefreshTokenRepository refreshTokens;
    private final UserAccounts accounts;
    private final CredentialVerifier credentials;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokens;
    private final Clock clock;

    SessionService(RefreshTokenRepository refreshTokens, UserAccounts accounts,
            CredentialVerifier credentials, PasswordEncoder passwordEncoder, TokenService tokens,
            Clock clock) {
        this.refreshTokens = refreshTokens;
        this.accounts = accounts;
        this.credentials = credentials;
        this.passwordEncoder = passwordEncoder;
        this.tokens = tokens;
        this.clock = clock;
    }

    /**
     * Exchanges a refresh token for a new pair. A token that was already used or revoked means
     * it may have been stolen, so the whole family is revoked and both parties must sign in again.
     */
    @Transactional(noRollbackFor = UnauthorizedException.class)
    public TokenPair refresh(String rawToken) {
        Instant now = clock.instant();
        RefreshToken current = refreshTokens.findByTokenHash(TokenService.hash(rawToken))
                .orElseThrow(AuthErrors::invalidRefreshToken);
        if (current.isRevoked()) {
            int revoked = refreshTokens.revokeFamily(current.getFamilyId(), now);
            LOG.warn("Refresh token reuse for user {}, family {}: revoked {} active tokens",
                    current.getUserId(), current.getFamilyId(), revoked);
            throw AuthErrors.invalidRefreshToken();
        }
        if (current.isExpiredAt(now)) {
            throw AuthErrors.invalidRefreshToken();
        }
        LoginAccount account = accounts.findById(current.getUserId())
                .filter(a -> a.active() && !a.isLockedAt(now))
                .orElse(null);
        if (account == null) {
            refreshTokens.revokeFamily(current.getFamilyId(), now);
            throw AuthErrors.invalidRefreshToken();
        }
        TokenPair next = tokens.issue(account.id(), current.getFamilyId(),
                account.passwordChangeRequired());
        current.replaceWith(next.refreshTokenId(), now);
        return next;
    }

    /** Ends the session the refresh token belongs to. Unknown tokens are ignored. */
    @Transactional
    public void logout(String rawToken) {
        refreshTokens.findByTokenHash(TokenService.hash(rawToken))
                .ifPresent(t -> refreshTokens.revokeFamily(t.getFamilyId(), clock.instant()));
    }

    /**
     * Changes the password, ends every session of the user and starts a new one. A wrong current
     * password counts as a failed login.
     */
    @Transactional(noRollbackFor = {UnauthorizedException.class, BusinessRuleException.class})
    public TokenPair changePassword(UUID userId, String currentPassword, String newPassword) {
        LoginAccount account = accounts.findById(userId)
                .orElseThrow(() -> new NotFoundException("User", userId));
        switch (credentials.verify(account, currentPassword)) {
            case LOCKED -> throw AuthErrors.accountLocked();
            case INVALID -> throw new BusinessRuleException("INVALID_CURRENT_PASSWORD",
                    "The current password is incorrect.");
            case VALID -> { }
        }
        if (!account.active()) {
            throw AuthErrors.accountDisabled();
        }
        PasswordPolicy.check(newPassword);
        if (passwordEncoder.matches(newPassword, account.passwordHash())) {
            throw new BusinessRuleException("PASSWORD_UNCHANGED",
                    "The new password must be different from the current one.");
        }
        accounts.changePasswordHash(userId, passwordEncoder.encode(newPassword));
        refreshTokens.revokeAllOfUser(userId, clock.instant());
        return tokens.issue(userId, UUID.randomUUID(), false);
    }
}
