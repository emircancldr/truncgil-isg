package com.truncgil.isg.user;

import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/** Finds active users by what they do, for modules that tell people about events. */
public interface UserDirectory {

    /** Active users holding the permission through a system role or a unit membership. */
    Set<UUID> activeUsersWithPermission(String permission);

    /** Active users who have the system role, for example {@code EXECUTIVE}. */
    Set<UUID> activeUsersWithRole(String roleCode);

    /** Active managers of the unit. */
    Set<UUID> activeUnitManagers(UUID unitId);

    /** The e-mail address of an active user, if one is recorded. */
    Optional<String> email(UUID userId);
}
