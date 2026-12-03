package com.truncgil.isg.user.application;

import com.truncgil.isg.shared.domain.NotFoundException;
import com.truncgil.isg.user.LoginAccount;
import com.truncgil.isg.user.UserAccounts;
import com.truncgil.isg.user.UserAuthorities;
import com.truncgil.isg.user.domain.AppUser;
import com.truncgil.isg.user.domain.AppUserRepository;
import com.truncgil.isg.user.domain.PermissionRepository;
import com.truncgil.isg.user.domain.RoleRepository;
import com.truncgil.isg.user.domain.UnitMemberRepository;
import java.time.Clock;
import java.time.Duration;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
class UserAccountService implements UserAccounts {

    private final AppUserRepository users;
    private final RoleRepository roles;
    private final PermissionRepository permissions;
    private final UnitMemberRepository unitMembers;
    private final Clock clock;

    UserAccountService(AppUserRepository users, RoleRepository roles,
            PermissionRepository permissions, UnitMemberRepository unitMembers, Clock clock) {
        this.users = users;
        this.roles = roles;
        this.permissions = permissions;
        this.unitMembers = unitMembers;
        this.clock = clock;
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<LoginAccount> findByLogin(String login) {
        String value = login.strip();
        Optional<AppUser> user = value.contains("@")
                ? users.findByEmailIgnoreCase(value)
                : users.findByEmployeeNo(value);
        return user.map(UserAccountService::toAccount);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<LoginAccount> findById(UUID userId) {
        return users.findById(userId).map(UserAccountService::toAccount);
    }

    @Override
    @Transactional(readOnly = true)
    public UserAuthorities authorities(UUID userId) {
        Set<String> roleCodes = new HashSet<>(roles.findCodesByUserId(userId));
        unitMembers.findByIdUserId(userId)
                .forEach(m -> roleCodes.add(m.getMemberRole().roleCode()));
        List<String> permissionCodes = roleCodes.isEmpty()
                ? List.of()
                : permissions.findCodesByRoleCodes(roleCodes);
        return new UserAuthorities(roleCodes, new HashSet<>(permissionCodes));
    }

    @Override
    public boolean recordFailedLogin(UUID userId, int maxAttempts, Duration lockDuration) {
        return lockedUser(userId).recordFailedLogin(clock.instant(), maxAttempts, lockDuration);
    }

    @Override
    public void recordSuccessfulLogin(UUID userId) {
        lockedUser(userId).recordSuccessfulLogin(clock.instant());
    }

    @Override
    public void changePasswordHash(UUID userId, String newPasswordHash) {
        lockedUser(userId).changePasswordHash(newPasswordHash);
    }

    private AppUser lockedUser(UUID userId) {
        return users.findWithLockById(userId)
                .orElseThrow(() -> new NotFoundException("User", userId));
    }

    private static LoginAccount toAccount(AppUser user) {
        return new LoginAccount(user.getId(), user.getPasswordHash(), user.isActive(),
                user.getLockedUntil(), user.isMustChangePassword());
    }
}
