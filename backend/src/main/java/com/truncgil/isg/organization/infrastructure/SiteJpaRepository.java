package com.truncgil.isg.organization.infrastructure;

import com.truncgil.isg.organization.domain.Site;
import com.truncgil.isg.organization.domain.SiteRepository;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface SiteJpaRepository extends JpaRepository<Site, UUID>, SiteRepository {

    @Override
    @Query(value = """
            SELECT id FROM site
            WHERE is_active AND boundary IS NOT NULL
              AND ST_Contains(boundary, ST_SetSRID(ST_MakePoint(:lon, :lat), 4326))
            LIMIT 1""", nativeQuery = true)
    Optional<UUID> findContaining(@Param("lon") double longitude, @Param("lat") double latitude);
}
