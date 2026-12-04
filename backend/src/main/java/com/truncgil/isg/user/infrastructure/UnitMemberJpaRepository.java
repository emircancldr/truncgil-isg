package com.truncgil.isg.user.infrastructure;

import com.truncgil.isg.user.domain.UnitMember;
import com.truncgil.isg.user.domain.UnitMemberRepository;
import com.truncgil.isg.user.domain.UnitMemberId;
import org.springframework.data.jpa.repository.JpaRepository;

interface UnitMemberJpaRepository
        extends JpaRepository<UnitMember, UnitMemberId>, UnitMemberRepository {
}
