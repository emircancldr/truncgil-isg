package com.truncgil.isg.user.domain;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Persistence port for {@link Permission}. Implemented in the infrastructure layer. */
public interface PermissionRepository {

    <S extends Permission> S save(S entity);

    Optional<Permission> findById(UUID id);

    Optional<Permission> findByCode(String code);

    /** Distinct permission codes of the given roles. */
    List<String> findCodesByRoleCodes(Collection<String> roleCodes);

    List<Permission> findAllByOrderByCodeAsc();

    List<Permission> findAllByCodeIn(Collection<String> codes);
}
