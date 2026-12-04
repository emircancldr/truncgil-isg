package com.truncgil.isg.user.domain;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Persistence port for {@link UnitMember}. Implemented in the infrastructure layer. */
public interface UnitMemberRepository {

    <S extends UnitMember> S save(S entity);

    Optional<UnitMember> findById(UnitMemberId id);

    List<UnitMember> findByIdUserId(UUID userId);

    List<UnitMember> findByIdUnitId(UUID unitId);

    void delete(UnitMember entity);
}
