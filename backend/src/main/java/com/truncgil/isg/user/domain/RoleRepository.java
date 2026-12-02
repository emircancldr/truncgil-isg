package com.truncgil.isg.user.domain;

import java.util.Optional;
import java.util.UUID;

/** Persistence port for {@link Role}. Implemented in the infrastructure layer. */
public interface RoleRepository {

    <S extends Role> S save(S entity);

    Optional<Role> findById(UUID id);

    Optional<Role> findByCode(String code);
}
