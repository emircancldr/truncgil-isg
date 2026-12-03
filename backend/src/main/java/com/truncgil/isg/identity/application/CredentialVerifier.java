package com.truncgil.isg.identity.application;

import com.truncgil.isg.user.LoginAccount;
import com.truncgil.isg.user.UserAccounts;
import java.time.Clock;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Checks a password against an account and applies the lockout rule: a locked account is not
 * checked at all, and every wrong password counts towards the next lock.
 */
@Component
class CredentialVerifier {

    enum Outcome { VALID, INVALID, LOCKED }

    private final UserAccounts accounts;
    private final PasswordEncoder passwordEncoder;
    private final AuthSettings settings;
    private final Clock clock;

    CredentialVerifier(UserAccounts accounts, PasswordEncoder passwordEncoder,
            AuthSettings settings, Clock clock) {
        this.accounts = accounts;
        this.passwordEncoder = passwordEncoder;
        this.settings = settings;
        this.clock = clock;
    }

    Outcome verify(LoginAccount account, String password) {
        if (account.isLockedAt(clock.instant())) {
            return Outcome.LOCKED;
        }
        if (passwordEncoder.matches(password, account.passwordHash())) {
            return Outcome.VALID;
        }
        boolean locked = accounts.recordFailedLogin(account.id(), settings.maxFailedAttempts(),
                settings.lockDuration());
        return locked ? Outcome.LOCKED : Outcome.INVALID;
    }
}
