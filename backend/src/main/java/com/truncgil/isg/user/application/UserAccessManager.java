package com.truncgil.isg.user.application;

import com.truncgil.isg.organization.UnitDirectory;
import com.truncgil.isg.organization.UnitRef;
import com.truncgil.isg.shared.domain.BusinessRuleException;
import com.truncgil.isg.user.application.UserViews.Membership;
import com.truncgil.isg.user.application.UserViews.UserDetail;
import com.truncgil.isg.user.domain.AppUser;
import com.truncgil.isg.user.domain.MemberRole;
import com.truncgil.isg.user.domain.Role;
import com.truncgil.isg.user.domain.RoleRepository;
import com.truncgil.isg.user.domain.UnitMember;
import com.truncgil.isg.user.domain.UnitMemberId;
import com.truncgil.isg.user.domain.UnitMemberRepository;
import com.truncgil.isg.user.domain.UserRole;
import com.truncgil.isg.user.domain.UserRoleId;
import com.truncgil.isg.user.domain.UserRoleRepository;
import java.time.Clock;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Component;

/**
 * Grants and revokes system roles and unit memberships. Shared by single user administration,
 * bulk assignment and import, so the rules are the same everywhere.
 */
@Component
class UserAccessManager {

    static final String EMPLOYEE = "EMPLOYEE";
    static final String SYSTEM_ADMIN = "SYSTEM_ADMIN";

    private final RoleRepository roles;
    private final UserRoleRepository userRoles;
    private final UnitMemberRepository unitMembers;
    private final UnitDirectory unitDirectory;
    private final Clock clock;

    UserAccessManager(RoleRepository roles, UserRoleRepository userRoles,
            UnitMemberRepository unitMembers, UnitDirectory unitDirectory, Clock clock) {
        this.roles = roles;
        this.userRoles = userRoles;
        this.unitMembers = unitMembers;
        this.unitDirectory = unitDirectory;
        this.clock = clock;
    }

    /** Checks that every code names a role that may be granted directly. */
    List<Role> assignableRoles(Collection<String> codes) {
        return codes.stream().distinct().map(this::assignableRole).toList();
    }

    void grant(AppUser user, Collection<Role> grantedRoles, UUID grantedBy) {
        for (Role role : grantedRoles) {
            UserRoleId id = new UserRoleId(user.getId(), role.getId());
            if (userRoles.findById(id).isEmpty()) {
                userRoles.save(new UserRole(user, role, grantedBy, clock.instant()));
            }
        }
    }

    void revoke(AppUser user, Collection<Role> revokedRoles) {
        for (Role role : revokedRoles) {
            if (EMPLOYEE.equals(role.getCode())) {
                throw new BusinessRuleException("EMPLOYEE_ROLE_REQUIRED",
                        "Every user keeps the EMPLOYEE role.");
            }
            userRoles.findById(new UserRoleId(user.getId(), role.getId()))
                    .ifPresent(userRoles::delete);
        }
    }

    /** Adds the membership or changes its role and title. The unit must be active. */
    void putMembership(AppUser user, UUID unitId, MemberRole memberRole, String title) {
        activeUnit(unitId);
        unitMembers.findById(new UnitMemberId(unitId, user.getId())).ifPresentOrElse(
                member -> member.changeRole(memberRole, title),
                () -> unitMembers.save(
                        new UnitMember(unitId, user, memberRole, title, clock.instant())));
    }

    void removeMembership(AppUser user, UUID unitId) {
        unitMembers.findById(new UnitMemberId(unitId, user.getId()))
                .ifPresent(unitMembers::delete);
    }

    UnitRef activeUnit(UUID unitId) {
        return unitDirectory.findById(unitId)
                .filter(UnitRef::active)
                .orElseThrow(() -> new BusinessRuleException("INVALID_UNIT",
                        "The unit must be an active unit."));
    }

    UserDetail detail(AppUser user) {
        List<String> roleCodes = roles.findCodesByUserId(user.getId()).stream().sorted().toList();
        List<Membership> units = unitMembers.findByIdUserId(user.getId()).stream()
                .map(m -> {
                    UnitRef unit = unitDirectory.findById(m.getId().unitId()).orElseThrow();
                    return new Membership(unit.id(), unit.code(), unit.name(),
                            m.getMemberRole().name(), m.getTitle());
                })
                .toList();
        return new UserDetail(user.getId(), user.getEmployeeNo(), user.getFullName(),
                user.getEmail(), user.getPhone(), user.getJobTitle(), user.getStatus(),
                user.isMustChangePassword(), user.getLockedUntil(), user.getLastLoginAt(),
                roleCodes, units, user.getVersion());
    }

    private Role assignableRole(String code) {
        Role role = roles.findByCode(code)
                .orElseThrow(() -> new BusinessRuleException("UNKNOWN_ROLE",
                        "Role " + code + " does not exist."));
        if (role.isSystem() && code.startsWith("UNIT_")) {
            throw new BusinessRuleException("ROLE_NOT_ASSIGNABLE",
                    "Unit roles come from unit memberships and cannot be granted directly.");
        }
        return role;
    }
}
