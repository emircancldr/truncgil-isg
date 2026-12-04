package com.truncgil.isg.organization.domain;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Persistence port for {@link Unit}. Implemented in the infrastructure layer. */
public interface UnitRepository {

    <S extends Unit> S save(S entity);

    Optional<Unit> findById(UUID id);

    Optional<Unit> findByCode(String code);

    List<Unit> findByParentId(UUID parentId);

    List<Unit> findAllByOrderByCodeAsc();

    boolean existsByParentIdAndActiveTrue(UUID parentId);

    <S extends Unit> S saveAndFlush(S entity);
}
