package com.truncgil.isg.user.application;

import com.truncgil.isg.user.domain.AppUser;
import com.truncgil.isg.user.domain.AppUserRepository;
import com.truncgil.isg.user.domain.Role;
import com.truncgil.isg.user.domain.RoleRepository;
import com.truncgil.isg.user.domain.UserRole;
import com.truncgil.isg.user.domain.UserRoleRepository;
import java.time.Clock;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Creates the first system administrator on an empty database, so a fresh installation can be
 * signed in to. The administrator must change the password at first login. Runs before every
 * other start-up loader: demo users would make the database look already set up.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
class BootstrapAdmin implements ApplicationRunner {

    private static final Logger LOG = LoggerFactory.getLogger(BootstrapAdmin.class);
    private static final int MIN_PASSWORD_LENGTH = 10;

    private final BootstrapAdminProperties properties;
    private final AppUserRepository users;
    private final RoleRepository roles;
    private final UserRoleRepository userRoles;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;

    BootstrapAdmin(BootstrapAdminProperties properties, AppUserRepository users,
            RoleRepository roles, UserRoleRepository userRoles, PasswordEncoder passwordEncoder,
            Clock clock) {
        this.properties = properties;
        this.users = users;
        this.roles = roles;
        this.userRoles = userRoles;
        this.passwordEncoder = passwordEncoder;
        this.clock = clock;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!properties.enabled() || users.count() > 0) {
            return;
        }
        if (properties.password().length() < MIN_PASSWORD_LENGTH) {
            throw new IllegalStateException("ISG_BOOTSTRAP_ADMIN_PASSWORD must have at least "
                    + MIN_PASSWORD_LENGTH + " characters");
        }
        AppUser admin = new AppUser(properties.employeeNo(), properties.fullName(),
                passwordEncoder.encode(properties.password()));
        admin.requirePasswordChange();
        users.save(admin);
        for (String code : List.of("EMPLOYEE", "SYSTEM_ADMIN")) {
            Role role = roles.findByCode(code)
                    .orElseThrow(() -> new IllegalStateException("Missing seeded role " + code));
            userRoles.save(new UserRole(admin, role, null, clock.instant()));
        }
        LOG.info("Created the first administrator '{}'; the password must be changed at "
                + "first login", properties.employeeNo());
    }
}
