package com.truncgil.isg.organization.domain;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Persistence port for {@link Category}. Implemented in the infrastructure layer. */
public interface CategoryRepository {

    <S extends Category> S save(S entity);

    Optional<Category> findById(UUID id);

    Optional<Category> findByCode(String code);

    List<Category> findAllByOrderByCodeAsc();

    <S extends Category> S saveAndFlush(S entity);
}
