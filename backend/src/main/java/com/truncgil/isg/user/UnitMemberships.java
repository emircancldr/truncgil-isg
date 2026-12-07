package com.truncgil.isg.user;

import java.util.Set;
import java.util.UUID;

/** Unit membership checks offered to the work order module. */
public interface UnitMemberships {

    /** Units in which the user is a manager. */
    Set<UUID> managedUnitIds(UUID userId);

    /** Whether the user is active and a member (manager or staff) of the unit. */
    boolean isActiveMember(UUID userId, UUID unitId);
}
