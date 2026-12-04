package com.truncgil.isg.user;

import java.util.UUID;

/** Published when an administrator deactivates a user; every session of the user must end. */
public record UserDeactivated(UUID userId) {
}
