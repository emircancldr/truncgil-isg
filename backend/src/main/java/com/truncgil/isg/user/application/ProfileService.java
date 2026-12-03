package com.truncgil.isg.user.application;

import com.truncgil.isg.shared.domain.NotFoundException;
import com.truncgil.isg.user.UserAccounts;
import com.truncgil.isg.user.UserAuthorities;
import com.truncgil.isg.user.domain.AppUser;
import com.truncgil.isg.user.domain.AppUserRepository;
import com.truncgil.isg.user.domain.UnitMemberRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Reads the profile shown on the {@code /me} endpoint. */
@Service
@Transactional(readOnly = true)
public class ProfileService {

    private final AppUserRepository users;
    private final UnitMemberRepository unitMembers;
    private final UserAccounts accounts;

    ProfileService(AppUserRepository users, UnitMemberRepository unitMembers,
            UserAccounts accounts) {
        this.users = users;
        this.unitMembers = unitMembers;
        this.accounts = accounts;
    }

    public UserProfile profile(UUID userId) {
        AppUser user = users.findById(userId)
                .orElseThrow(() -> new NotFoundException("User", userId));
        UserAuthorities authorities = accounts.authorities(userId);
        List<UserProfile.Membership> units = unitMembers.findByIdUserId(userId).stream()
                .map(m -> new UserProfile.Membership(m.getId().unitId(),
                        m.getMemberRole().name(), m.getTitle()))
                .toList();
        return new UserProfile(user.getId(), user.getEmployeeNo(), user.getFullName(),
                user.getEmail(), user.getPhone(), user.getJobTitle(), authorities.roles(),
                authorities.permissions(), units, user.isMustChangePassword(),
                user.getKvkkConsentAt() == null);
    }
}
