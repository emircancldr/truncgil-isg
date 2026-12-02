package com.truncgil.isg.user.domain;

import java.util.Optional;
import java.util.UUID;

/** Persistence port for {@link AppUser}. Implemented in the infrastructure layer. */
public interface AppUserRepository {

    <S extends AppUser> S save(S entity);

    Optional<AppUser> findById(UUID id);

    Optional<AppUser> findByEmployeeNo(String employeeNo);

    Optional<AppUser> findByEmailIgnoreCase(String email);
}
