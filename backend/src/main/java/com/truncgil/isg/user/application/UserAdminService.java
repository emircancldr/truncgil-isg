package com.truncgil.isg.user.application;

import com.truncgil.isg.shared.application.CurrentUserProvider;
import com.truncgil.isg.shared.application.SearchPatterns;
import com.truncgil.isg.shared.domain.BusinessRuleException;
import com.truncgil.isg.shared.domain.ConflictException;
import com.truncgil.isg.shared.domain.NotFoundException;
import com.truncgil.isg.user.UserDeactivated;
import com.truncgil.isg.user.UserPasswordReset;
import com.truncgil.isg.user.application.UserCommands.CreateUser;
import com.truncgil.isg.user.application.UserCommands.SetMembership;
import com.truncgil.isg.user.application.UserCommands.SetRoles;
import com.truncgil.isg.user.application.UserCommands.UpdateUser;
import com.truncgil.isg.user.application.UserViews.TemporaryPassword;
import com.truncgil.isg.user.application.UserViews.UserDetail;
import com.truncgil.isg.user.application.UserViews.UserSummary;
import com.truncgil.isg.user.domain.AppUser;
import com.truncgil.isg.user.domain.AppUserRepository;
import com.truncgil.isg.user.domain.Role;
import com.truncgil.isg.user.domain.RoleRepository;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** User administration for system administrators. Users are deactivated, never deleted. */
@Service
@Transactional
public class UserAdminService {

    private final AppUserRepository users;
    private final UserQueries queries;
    private final RoleRepository roles;
    private final UserAccessManager access;
    private final PasswordEncoder passwordEncoder;
    private final CurrentUserProvider currentUser;
    private final ApplicationEventPublisher events;

    UserAdminService(AppUserRepository users, UserQueries queries, RoleRepository roles,
            UserAccessManager access, PasswordEncoder passwordEncoder,
            CurrentUserProvider currentUser, ApplicationEventPublisher events) {
        this.users = users;
        this.queries = queries;
        this.roles = roles;
        this.access = access;
        this.passwordEncoder = passwordEncoder;
        this.currentUser = currentUser;
        this.events = events;
    }

    @Transactional(readOnly = true)
    public Page<UserSummary> search(UserFilter filter, Pageable pageable) {
        return queries.search(SearchPatterns.contains(filter.q()), filter.status(),
                filter.unitId(), filter.roleCode(), pageable).map(UserSummary::of);
    }

    @Transactional(readOnly = true)
    public UserDetail get(UUID id) {
        return access.detail(load(id));
    }

    public TemporaryPassword create(CreateUser command) {
        if (users.findByEmployeeNo(command.employeeNo()).isPresent()) {
            throw new ConflictException("EMPLOYEE_NO_ALREADY_USED",
                    "Employee number " + command.employeeNo() + " is already used.");
        }
        requireFreeEmail(command.email(), null);
        List<String> roleCodes = new ArrayList<>(
                command.roles() == null ? List.of() : command.roles());
        roleCodes.add(UserAccessManager.EMPLOYEE);
        List<Role> granted = access.assignableRoles(roleCodes);
        String password = TemporaryPasswords.generate();
        AppUser user = new AppUser(command.employeeNo(), command.fullName(),
                passwordEncoder.encode(password));
        user.updateContact(blankToNull(command.email()), command.phone(), command.jobTitle());
        user.requirePasswordChange();
        users.saveAndFlush(user);
        access.grant(user, granted, currentUser.require().id());
        return new TemporaryPassword(access.detail(user), password);
    }

    public UserDetail update(UUID id, int version, UpdateUser command) {
        AppUser user = load(id);
        user.checkVersion(version);
        requireFreeEmail(command.email(), id);
        user.updateProfile(command.fullName(), blankToNull(command.email()), command.phone(),
                command.jobTitle());
        return access.detail(users.saveAndFlush(user));
    }

    /**
     * Deactivates the user and ends all of their sessions. Administrators cannot deactivate
     * themselves.
     */
    public UserDetail deactivate(UUID id, int version) {
        requireNotSelf(id, "You cannot deactivate your own account.");
        AppUser user = load(id);
        user.checkVersion(version);
        user.deactivate();
        events.publishEvent(new UserDeactivated(id));
        return access.detail(users.saveAndFlush(user));
    }

    public UserDetail activate(UUID id, int version) {
        AppUser user = load(id);
        user.checkVersion(version);
        user.activate();
        return access.detail(users.saveAndFlush(user));
    }

    /** Sets a new temporary password, lifts a lock and ends all sessions of the user. */
    public TemporaryPassword resetPassword(UUID id) {
        AppUser user = load(id);
        String password = TemporaryPasswords.generate();
        user.resetPassword(passwordEncoder.encode(password));
        events.publishEvent(new UserPasswordReset(id));
        return new TemporaryPassword(access.detail(users.saveAndFlush(user)), password);
    }

    public UserDetail setRoles(UUID id, SetRoles command) {
        AppUser user = load(id);
        List<String> wanted = new ArrayList<>(command.roles());
        wanted.add(UserAccessManager.EMPLOYEE);
        if (!wanted.contains(UserAccessManager.SYSTEM_ADMIN)) {
            requireNotSelf(id, "You cannot remove your own administrator role.");
        }
        List<Role> granted = access.assignableRoles(wanted);
        List<Role> revoked = roles.findCodesByUserId(id).stream()
                .filter(code -> !wanted.contains(code))
                .map(code -> roles.findByCode(code).orElseThrow())
                .toList();
        access.revoke(user, revoked);
        access.grant(user, granted, currentUser.require().id());
        return access.detail(user);
    }

    public UserDetail putMembership(UUID id, UUID unitId, SetMembership command) {
        AppUser user = load(id);
        access.putMembership(user, unitId, command.memberRole(), command.title());
        return access.detail(user);
    }

    public UserDetail removeMembership(UUID id, UUID unitId) {
        AppUser user = load(id);
        access.removeMembership(user, unitId);
        return access.detail(user);
    }

    private void requireFreeEmail(String email, UUID ownerId) {
        if (email == null || email.isBlank()) {
            return;
        }
        users.findByEmailIgnoreCase(email.strip())
                .filter(other -> !other.getId().equals(ownerId))
                .ifPresent(other -> {
                    throw new ConflictException("EMAIL_ALREADY_USED",
                            "E-mail " + email + " is already used by another user.");
                });
    }

    private void requireNotSelf(UUID id, String message) {
        if (currentUser.require().id().equals(id)) {
            throw new BusinessRuleException("CANNOT_CHANGE_OWN_ACCESS", message);
        }
    }

    private AppUser load(UUID id) {
        return users.findById(id).orElseThrow(() -> new NotFoundException("User", id));
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }
}
