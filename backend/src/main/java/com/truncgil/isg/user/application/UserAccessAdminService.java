package com.truncgil.isg.user.application;

import com.truncgil.isg.shared.application.CurrentUserProvider;
import com.truncgil.isg.shared.domain.BusinessRuleException;
import com.truncgil.isg.shared.domain.NotFoundException;
import com.truncgil.isg.user.application.UserCommands.SetMembership;
import com.truncgil.isg.user.application.UserCommands.SetRoles;
import com.truncgil.isg.user.application.UserViews.UserDetail;
import com.truncgil.isg.user.domain.AppUser;
import com.truncgil.isg.user.domain.AppUserRepository;
import com.truncgil.isg.user.domain.Role;
import com.truncgil.isg.user.domain.RoleRepository;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * System roles and unit memberships of one user. Changes reach the user's permissions with the
 * next access token and are written to the audit log like the other user changes.
 */
@Service
@Transactional
public class UserAccessAdminService {

    private final AppUserRepository users;
    private final RoleRepository roles;
    private final UserAccessManager access;
    private final UserChangeLog changes;
    private final CurrentUserProvider currentUser;

    UserAccessAdminService(AppUserRepository users, RoleRepository roles,
            UserAccessManager access, UserChangeLog changes, CurrentUserProvider currentUser) {
        this.users = users;
        this.roles = roles;
        this.access = access;
        this.changes = changes;
        this.currentUser = currentUser;
    }

    /** Replaces the system roles; EMPLOYEE is always kept and admins keep their own role. */
    public UserDetail setRoles(UUID id, SetRoles command) {
        AppUser user = load(id);
        List<String> wanted = new ArrayList<>(command.roles());
        wanted.add(UserAccessManager.EMPLOYEE);
        if (!wanted.contains(UserAccessManager.SYSTEM_ADMIN)) {
            if (currentUser.require().id().equals(id)) {
                throw new BusinessRuleException("CANNOT_CHANGE_OWN_ACCESS",
                        "You cannot remove your own administrator role.");
            }
        }
        List<Role> granted = access.assignableRoles(wanted);
        List<Role> revoked = roles.findCodesByUserId(id).stream()
                .filter(code -> !wanted.contains(code))
                .map(code -> roles.findByCode(code).orElseThrow())
                .toList();
        return changes.record("USER_ROLES_CHANGED", user, () -> {
            access.revoke(user, revoked);
            access.grant(user, granted, currentUser.require().id());
            return access.detail(user);
        });
    }

    public UserDetail putMembership(UUID id, UUID unitId, SetMembership command) {
        AppUser user = load(id);
        return changes.record("USER_MEMBERSHIP_CHANGED", user, () -> {
            access.putMembership(user, unitId, command.memberRole(), command.title());
            return access.detail(user);
        });
    }

    public UserDetail removeMembership(UUID id, UUID unitId) {
        AppUser user = load(id);
        return changes.record("USER_MEMBERSHIP_REMOVED", user, () -> {
            access.removeMembership(user, unitId);
            return access.detail(user);
        });
    }

    private AppUser load(UUID id) {
        return users.findById(id).orElseThrow(() -> new NotFoundException("User", id));
    }
}
