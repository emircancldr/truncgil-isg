package com.truncgil.isg.user;

import java.time.Duration;
import java.util.Optional;
import java.util.UUID;

/**
 * Account operations the user module offers to the identity module. Credentials and login
 * counters live on the user record; the login rules themselves belong to identity.
 */
public interface UserAccounts {

    /** Finds an account by e-mail (when the value contains {@code @}) or by employee number. */
    Optional<LoginAccount> findByLogin(String login);

    Optional<LoginAccount> findById(UUID userId);

    UserAuthorities authorities(UUID userId);

    /**
     * Counts a failed login and locks the account for {@code lockDuration} when the count
     * reaches {@code maxAttempts}.
     *
     * @return true when this attempt locked the account
     */
    boolean recordFailedLogin(UUID userId, int maxAttempts, Duration lockDuration);

    void recordSuccessfulLogin(UUID userId);

    void changePasswordHash(UUID userId, String newPasswordHash);
}
