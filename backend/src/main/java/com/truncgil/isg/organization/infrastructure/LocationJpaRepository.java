package com.truncgil.isg.organization.infrastructure;

import com.truncgil.isg.organization.domain.Location;
import com.truncgil.isg.organization.domain.LocationRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface LocationJpaRepository extends JpaRepository<Location, UUID>, LocationRepository {

    @Override
    @Query(value = "SELECT * FROM location WHERE path <@ CAST(:path AS ltree) ORDER BY path",
            nativeQuery = true)
    List<Location> findSubtree(@Param("path") String path);
}
