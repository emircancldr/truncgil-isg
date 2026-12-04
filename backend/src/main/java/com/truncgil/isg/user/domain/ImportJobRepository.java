package com.truncgil.isg.user.domain;

import java.util.Optional;
import java.util.UUID;

/** Persistence port for {@link ImportJob}. Implemented in the infrastructure layer. */
public interface ImportJobRepository {

    <S extends ImportJob> S save(S entity);

    Optional<ImportJob> findById(UUID id);
}
