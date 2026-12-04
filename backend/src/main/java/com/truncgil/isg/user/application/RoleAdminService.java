package com.truncgil.isg.user.application;

import com.truncgil.isg.shared.domain.BusinessRuleException;
import com.truncgil.isg.shared.domain.ConflictException;
import com.truncgil.isg.shared.domain.NotFoundException;
import com.truncgil.isg.user.application.RoleCommands.CreateRole;
import com.truncgil.isg.user.application.RoleCommands.UpdateRole;
import com.truncgil.isg.user.application.RoleViews.PermissionView;
import com.truncgil.isg.user.application.RoleViews.RoleView;
import com.truncgil.isg.user.domain.Permission;
import com.truncgil.isg.user.domain.PermissionRepository;
import com.truncgil.isg.user.domain.Role;
import com.truncgil.isg.user.domain.RoleRepository;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Custom roles as permission sets. System roles are read only. */
@Service
@Transactional
public class RoleAdminService {

    private final RoleRepository roles;
    private final PermissionRepository permissions;

    RoleAdminService(RoleRepository roles, PermissionRepository permissions) {
        this.roles = roles;
        this.permissions = permissions;
    }

    @Transactional(readOnly = true)
    public List<RoleView> list() {
        return roles.findAllByOrderByCodeAsc().stream().map(RoleView::of).toList();
    }

    @Transactional(readOnly = true)
    public RoleView get(UUID id) {
        return RoleView.of(load(id));
    }

    @Transactional(readOnly = true)
    public List<PermissionView> permissions() {
        return permissions.findAllByOrderByCodeAsc().stream().map(PermissionView::of).toList();
    }

    public RoleView create(CreateRole command) {
        if (roles.findByCode(command.code()).isPresent()) {
            throw new ConflictException("CODE_ALREADY_USED",
                    "Role code " + command.code() + " is already used.");
        }
        Role role = new Role(command.code(), command.name(), false);
        role.replacePermissions(existing(command.permissions()));
        return RoleView.of(roles.saveAndFlush(role));
    }

    public RoleView update(UUID id, int version, UpdateRole command) {
        Role role = load(id);
        role.checkVersion(version);
        if (role.isSystem()) {
            throw new BusinessRuleException("SYSTEM_ROLE_READ_ONLY",
                    "System roles are maintained by the application and cannot be edited.");
        }
        role.rename(command.name());
        role.replacePermissions(existing(command.permissions()));
        return RoleView.of(roles.saveAndFlush(role));
    }

    private Set<Permission> existing(List<String> codes) {
        Set<String> wanted = new HashSet<>(codes);
        List<Permission> found = permissions.findAllByCodeIn(wanted);
        if (found.size() != wanted.size()) {
            wanted.removeAll(found.stream().map(Permission::getCode).toList());
            throw new BusinessRuleException("UNKNOWN_PERMISSION",
                    "Unknown permissions: " + String.join(", ", wanted.stream().sorted().toList()));
        }
        return new HashSet<>(found);
    }

    private Role load(UUID id) {
        return roles.findById(id).orElseThrow(() -> new NotFoundException("Role", id));
    }
}
