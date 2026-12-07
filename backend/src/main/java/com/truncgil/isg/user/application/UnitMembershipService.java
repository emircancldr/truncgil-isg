package com.truncgil.isg.user.application;

import com.truncgil.isg.user.UnitMemberships;
import com.truncgil.isg.user.domain.AppUser;
import com.truncgil.isg.user.domain.AppUserRepository;
import com.truncgil.isg.user.domain.MemberRole;
import com.truncgil.isg.user.domain.UnitMemberId;
import com.truncgil.isg.user.domain.UnitMemberRepository;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class UnitMembershipService implements UnitMemberships {

    private final UnitMemberRepository unitMembers;
    private final AppUserRepository users;

    UnitMembershipService(UnitMemberRepository unitMembers, AppUserRepository users) {
        this.unitMembers = unitMembers;
        this.users = users;
    }

    @Override
    public Set<UUID> managedUnitIds(UUID userId) {
        return unitMembers.findByIdUserId(userId).stream()
                .filter(m -> m.getMemberRole() == MemberRole.MANAGER)
                .map(m -> m.getId().unitId())
                .collect(Collectors.toSet());
    }

    @Override
    public boolean isActiveMember(UUID userId, UUID unitId) {
        return users.findById(userId).map(AppUser::isActive).orElse(false)
                && unitMembers.findById(new UnitMemberId(unitId, userId)).isPresent();
    }
}
