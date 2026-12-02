package com.truncgil.isg.user.domain;

import jakarta.persistence.Embeddable;
import java.io.Serializable;
import java.util.UUID;

/** Composite key of {@link UnitMember}. */
@Embeddable
public record UnitMemberId(UUID unitId, UUID userId) implements Serializable {
}
