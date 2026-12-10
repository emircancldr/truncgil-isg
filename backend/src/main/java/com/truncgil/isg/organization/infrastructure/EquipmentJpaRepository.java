package com.truncgil.isg.organization.infrastructure;

import com.truncgil.isg.organization.application.EquipmentQueries;
import com.truncgil.isg.organization.domain.Equipment;
import com.truncgil.isg.organization.domain.EquipmentRepository;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface EquipmentJpaRepository
        extends JpaRepository<Equipment, UUID>, EquipmentRepository, EquipmentQueries {

    @Override
    @Query("""
            select e from Equipment e
            where (:locationId is null or e.locationId = :locationId)
              and (lower(e.code) like :pattern escape '\\'
                   or lower(e.name) like :pattern escape '\\')""")
    Page<Equipment> search(@Param("locationId") UUID locationId,
            @Param("pattern") String pattern, Pageable pageable);

    @Override
    @Query("""
            select e from Equipment e
            where e.active = true
              and (lower(e.code) like :pattern escape '\\'
                   or lower(e.name) like :pattern escape '\\')""")
    Page<Equipment> searchActive(@Param("pattern") String pattern, Pageable pageable);
}
