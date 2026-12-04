package com.truncgil.isg.user.application;

import com.truncgil.isg.user.domain.Permission;
import com.truncgil.isg.user.domain.Role;
import java.util.List;
import java.util.UUID;

/** Response bodies of role administration. */
public final class RoleViews {

    private RoleViews() {
    }

    /** A role; system roles are maintained by the seed migration and cannot be edited. */
    public record RoleView(UUID id, String code, String name, boolean system,
            List<String> permissions, Integer version) {

        static RoleView of(Role role) {
            return new RoleView(role.getId(), role.getCode(), role.getName(), role.isSystem(),
                    role.getPermissions().stream().map(Permission::getCode).sorted().toList(),
                    role.getVersion());
        }
    }

    public record PermissionView(String code, String description) {

        static PermissionView of(Permission permission) {
            return new PermissionView(permission.getCode(), permission.getDescription());
        }
    }
}
