package com.truncgil.isg.user;

import java.time.Instant;
import java.util.UUID;

/**
 * What the identity module needs to check a login.
 *
 * @param active false for deactivated or administratively locked users
 * @param lockedUntil end of the temporary lock after failed logins, or null
 */
public record LoginAccount(UUID id, String passwordHash, boolean active, Instant lockedUntil,
        boolean passwordChangeRequired) {

    public boolean isLockedAt(Instant now) {
        return lockedUntil != null && lockedUntil.isAfter(now);
    }
}
