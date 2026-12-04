package com.truncgil.isg.user.domain;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Persistence port for {@link UserRole}. Implemented in the infrastructure layer. */
public interface UserRoleRepository {

    <S extends UserRole> S save(S entity);

    Optional<UserRole> findById(UserRoleId id);

    List<UserRole> findByIdUserId(UUID userId);

    void delete(UserRole entity);
}
