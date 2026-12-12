package com.truncgil.isg.user.application;

import com.truncgil.isg.organization.UnitDirectory;
import com.truncgil.isg.organization.UnitRef;
import com.truncgil.isg.shared.domain.NotFoundException;
import com.truncgil.isg.user.UserAccounts;
import com.truncgil.isg.user.UserAuthorities;
import com.truncgil.isg.user.application.UserViews.Membership;
import com.truncgil.isg.user.domain.AppUser;
import com.truncgil.isg.user.domain.AppUserRepository;
import com.truncgil.isg.user.domain.UnitMemberRepository;
import java.time.Clock;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** The profile shown on the {@code /me} endpoint and the privacy notice consent. */
@Service
@Transactional(readOnly = true)
public class ProfileService {

    private final AppUserRepository users;
    private final UnitMemberRepository unitMembers;
    private final UnitDirectory unitDirectory;
    private final UserAccounts accounts;
    private final Clock clock;

    ProfileService(AppUserRepository users, UnitMemberRepository unitMembers,
            UnitDirectory unitDirectory, UserAccounts accounts, Clock clock) {
        this.users = users;
        this.unitMembers = unitMembers;
        this.unitDirectory = unitDirectory;
        this.accounts = accounts;
        this.clock = clock;
    }

    public UserProfile profile(UUID userId) {
        AppUser user = find(userId);
        UserAuthorities authorities = accounts.authorities(userId);
        List<Membership> units = unitMembers.findByIdUserId(userId).stream()
                .map(m -> {
                    UUID unitId = m.getId().unitId();
                    UnitRef unit = unitDirectory.findById(unitId).orElse(null);
                    return new Membership(unitId, unit == null ? null : unit.code(),
                            unit == null ? null : unit.name(), m.getMemberRole().name(),
                            m.getTitle());
                })
                .toList();
        return new UserProfile(user.getId(), user.getEmployeeNo(), user.getFullName(),
                user.getEmail(), user.getPhone(), user.getJobTitle(), authorities.roles(),
                authorities.permissions(), units, user.isMustChangePassword(),
                user.getKvkkConsentAt() == null);
    }

    /**
     * Accepts the privacy notice (KVKK, implementation plan section 13.4) shown at first login.
     * Accepting again keeps the first time.
     */
    @Transactional
    public void giveKvkkConsent(UUID userId) {
        find(userId).giveKvkkConsent(clock.instant());
    }

    private AppUser find(UUID userId) {
        return users.findById(userId).orElseThrow(() -> new NotFoundException("User", userId));
    }
}
