package com.truncgil.isg.user.domain;

import jakarta.persistence.Embeddable;
import java.io.Serializable;
import java.util.UUID;

/** Composite key of {@link UserRole}. */
@Embeddable
public record UserRoleId(UUID userId, UUID roleId) implements Serializable {
}
