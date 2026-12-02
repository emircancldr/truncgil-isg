package com.truncgil.isg.user.infrastructure;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.truncgil.isg.organization.domain.Unit;
import com.truncgil.isg.organization.domain.UnitRepository;
import com.truncgil.isg.organization.domain.UnitType;
import com.truncgil.isg.testsupport.RepositoryTest;
import com.truncgil.isg.user.domain.AppUser;
import com.truncgil.isg.user.domain.AppUserRepository;
import com.truncgil.isg.user.domain.MemberRole;
import com.truncgil.isg.user.domain.Permission;
import com.truncgil.isg.user.domain.PermissionRepository;
import com.truncgil.isg.user.domain.Role;
import com.truncgil.isg.user.domain.RoleRepository;
import com.truncgil.isg.user.domain.UnitMember;
import com.truncgil.isg.user.domain.UnitMemberRepository;
import com.truncgil.isg.user.domain.UserRole;
import com.truncgil.isg.user.domain.UserRoleRepository;
import com.truncgil.isg.user.domain.UserStatus;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceException;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

@RepositoryTest
class UserRepositoryTest {

    private static final String HASH = "$2a$12$abcdefghijklmnopqrstuuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0";

    @Autowired private AppUserRepository users;
    @Autowired private RoleRepository roles;
    @Autowired private PermissionRepository permissions;
    @Autowired private UserRoleRepository userRoles;
    @Autowired private UnitMemberRepository unitMembers;
    @Autowired private UnitRepository units;
    @Autowired private EntityManager entityManager;

    @Test
    void findsUserByEmployeeNoAndCaseInsensitiveEmail() {
        AppUser user = new AppUser("10042", "Ayşe Yılmaz", HASH);
        user.updateContact("ayse.yilmaz@example.com", "+90 555 000 00 00", "Elektrik Teknisyeni");
        user.requirePasswordChange();
        users.save(user);
        flushAndClear();

        AppUser found = users.findByEmployeeNo("10042").orElseThrow();
        assertThat(found.getStatus()).isEqualTo(UserStatus.ACTIVE);
        assertThat(found.isMustChangePassword()).isTrue();
        assertThat(users.findByEmailIgnoreCase("AYSE.YILMAZ@example.com")).isPresent();
    }

    @Test
    void rejectsSameEmailWithDifferentCase() {
        AppUser first = new AppUser("1", "Ali Kaya", HASH);
        first.updateContact("ali@example.com", null, null);
        AppUser second = new AppUser("2", "Ali Kaya", HASH);
        second.updateContact("ALI@example.com", null, null);
        users.save(first);
        users.save(second);

        assertThatThrownBy(entityManager::flush).isInstanceOf(PersistenceException.class);
    }

    @Test
    void storesRolePermissionsUserRolesAndUnitMemberships() {
        Permission create = permissions.save(new Permission("report.create", "Bildirim oluşturma"));
        Permission view = permissions.save(new Permission("report.view.own", "Kendi bildirimleri"));
        Role employee = new Role("EMPLOYEE", "Çalışan", true);
        employee.grant(create);
        employee.grant(view);
        roles.save(employee);
        AppUser user = users.save(new AppUser("10042", "Ayşe Yılmaz", HASH));
        Unit unit = units.save(new Unit("ELEK", "Elektrik Bakım", UnitType.UNIT));
        Instant now = Instant.now();
        userRoles.save(new UserRole(user, employee, null, now));
        unitMembers.save(new UnitMember(unit.getId(), user, MemberRole.MANAGER, "Elektrik Bakım Şefi", now));
        flushAndClear();

        assertThat(roles.findByCode("EMPLOYEE").orElseThrow().getPermissions())
                .extracting(Permission::getCode)
                .containsExactlyInAnyOrder("report.create", "report.view.own");
        assertThat(userRoles.findByIdUserId(user.getId())).singleElement()
                .satisfies(r -> assertThat(r.getId().roleId()).isEqualTo(employee.getId()));
        assertThat(unitMembers.findByIdUnitId(unit.getId())).singleElement()
                .satisfies(m -> assertThat(m.getMemberRole()).isEqualTo(MemberRole.MANAGER));
    }

    private void flushAndClear() {
        entityManager.flush();
        entityManager.clear();
    }
}
