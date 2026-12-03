package com.truncgil.isg.user;

import java.util.Set;

/**
 * Effective roles of a user (system roles plus the roles that come from unit memberships) and the
 * union of their permissions.
 */
public record UserAuthorities(Set<String> roles, Set<String> permissions) {

    public UserAuthorities {
        roles = Set.copyOf(roles);
        permissions = Set.copyOf(permissions);
    }
}
