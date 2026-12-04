package com.truncgil.isg.user.domain;

import java.util.Optional;
import java.util.UUID;

/** Persistence port for {@link AppUser}. Implemented in the infrastructure layer. */
public interface AppUserRepository {

    <S extends AppUser> S save(S entity);

    Optional<AppUser> findById(UUID id);

    Optional<AppUser> findByEmployeeNo(String employeeNo);

    Optional<AppUser> findByEmailIgnoreCase(String email);

    /** Loads the user with a row lock, so concurrent logins update the counters one by one. */
    Optional<AppUser> findWithLockById(UUID id);

    long count();

    <S extends AppUser> S saveAndFlush(S entity);
}
