package com.truncgil.isg.identity.application;

import com.truncgil.isg.identity.domain.RefreshTokenRepository;
import com.truncgil.isg.user.UserDeactivated;
import com.truncgil.isg.user.UserPasswordReset;
import java.time.Clock;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.stereotype.Component;

/**
 * Ends every session of a user who was deactivated or got a new password from an administrator.
 * Runs after the user change is committed; failed runs are retried from the event registry.
 */
@Component
class UserSessionRevoker {

    private final RefreshTokenRepository refreshTokens;
    private final Clock clock;

    UserSessionRevoker(RefreshTokenRepository refreshTokens, Clock clock) {
        this.refreshTokens = refreshTokens;
        this.clock = clock;
    }

    @ApplicationModuleListener
    void on(UserDeactivated event) {
        refreshTokens.revokeAllOfUser(event.userId(), clock.instant());
    }

    @ApplicationModuleListener
    void on(UserPasswordReset event) {
        refreshTokens.revokeAllOfUser(event.userId(), clock.instant());
    }
}
