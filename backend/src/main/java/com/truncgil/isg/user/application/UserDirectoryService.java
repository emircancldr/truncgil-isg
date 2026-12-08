package com.truncgil.isg.user.application;

import com.truncgil.isg.user.UserDirectory;
import java.util.HashSet;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Active users by permission, role or unit, for the notification module. */
@Service
@Transactional(readOnly = true)
class UserDirectoryService implements UserDirectory {

    private final DirectoryQueries queries;

    UserDirectoryService(DirectoryQueries queries) {
        this.queries = queries;
    }

    @Override
    public Set<UUID> activeUsersWithPermission(String permission) {
        return new HashSet<>(queries.activeUsersWithPermission(permission));
    }

    @Override
    public Set<UUID> activeUsersWithRole(String roleCode) {
        return new HashSet<>(queries.activeUsersWithRole(roleCode));
    }

    @Override
    public Set<UUID> activeUnitManagers(UUID unitId) {
        return new HashSet<>(queries.activeUnitManagers(unitId));
    }

    @Override
    public Optional<String> email(UUID userId) {
        return queries.activeUserEmail(userId);
    }
}
