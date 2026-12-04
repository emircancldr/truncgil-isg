package com.truncgil.isg.organization.domain;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Persistence port for {@link Site}. Implemented in the infrastructure layer. */
public interface SiteRepository {

    <S extends Site> S save(S entity);

    Optional<Site> findById(UUID id);

    Optional<Site> findByCode(String code);

    List<Site> findAllByOrderByCodeAsc();

    <S extends Site> S saveAndFlush(S entity);

    /** An active site whose boundary contains the point. */
    Optional<UUID> findContaining(double longitude, double latitude);
}
