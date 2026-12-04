package com.truncgil.isg.user;

import java.util.UUID;

/**
 * Published when an administrator resets a user's password; every session of the user must end.
 */
public record UserPasswordReset(UUID userId) {
}
