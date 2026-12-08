package com.truncgil.isg.user.application;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Recipient lookups over users, roles and memberships. Implemented with SQL. */
public interface DirectoryQueries {

    List<UUID> activeUsersWithPermission(String permission);

    List<UUID> activeUsersWithRole(String roleCode);

    List<UUID> activeUnitManagers(UUID unitId);

    Optional<String> activeUserEmail(UUID userId);
}
