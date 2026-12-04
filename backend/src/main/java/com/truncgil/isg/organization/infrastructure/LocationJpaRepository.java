package com.truncgil.isg.organization.infrastructure;

import com.truncgil.isg.organization.domain.Location;
import com.truncgil.isg.organization.domain.LocationRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface LocationJpaRepository extends JpaRepository<Location, UUID>, LocationRepository {

    @Override
    @Query(value = "SELECT * FROM location WHERE path <@ CAST(:path AS ltree) ORDER BY path",
            nativeQuery = true)
    List<Location> findSubtree(@Param("path") String path);

    /** Nested areas: the one with the longest path (a room inside a building) wins. */
    @Override
    @Query(value = """
            SELECT id FROM location
            WHERE site_id = :siteId AND is_active AND area IS NOT NULL
              AND ST_Contains(area, ST_SetSRID(ST_MakePoint(:lon, :lat), 4326))
            ORDER BY nlevel(path) DESC
            LIMIT 1""", nativeQuery = true)
    Optional<UUID> findDeepestContaining(@Param("siteId") UUID siteId,
            @Param("lon") double longitude, @Param("lat") double latitude);
}
