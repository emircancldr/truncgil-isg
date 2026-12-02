package com.truncgil.isg.organization.domain;

import java.util.Optional;
import java.util.UUID;

/** Persistence port for {@link Category}. Implemented in the infrastructure layer. */
public interface CategoryRepository {

    <S extends Category> S save(S entity);

    Optional<Category> findById(UUID id);

    Optional<Category> findByCode(String code);
}
