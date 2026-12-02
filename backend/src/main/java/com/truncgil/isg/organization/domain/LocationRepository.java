package com.truncgil.isg.organization.domain;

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
}
