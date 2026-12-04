package com.truncgil.isg.organization.domain;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Persistence port for {@link Location}. Implemented in the infrastructure layer. */
public interface LocationRepository {

    <S extends Location> S save(S entity);

    Optional<Location> findById(UUID id);

    Optional<Location> findByQrCode(String qrCode);

    /** The location with the given path and all of its descendants, ordered by path. */
    List<Location> findSubtree(String path);

    /** All locations of a site, parents before their children. */
    List<Location> findBySiteIdOrderByPathAsc(UUID siteId);

    List<Location> findAllByIdIn(Collection<UUID> ids);

    boolean existsBySiteIdAndCode(UUID siteId, String code);

    boolean existsByParentIdAndActiveTrue(UUID parentId);

    <S extends Location> S saveAndFlush(S entity);

    /** The deepest active location of the site whose drawn area contains the point. */
    Optional<UUID> findDeepestContaining(UUID siteId, double longitude, double latitude);
}
