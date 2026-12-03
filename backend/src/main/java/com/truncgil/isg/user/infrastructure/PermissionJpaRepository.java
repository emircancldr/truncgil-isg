package com.truncgil.isg.user.infrastructure;

import com.truncgil.isg.user.domain.Permission;
import com.truncgil.isg.user.domain.PermissionRepository;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface PermissionJpaRepository extends JpaRepository<Permission, UUID>, PermissionRepository {

    @Override
    @Query("select distinct p.code from Role r join r.permissions p where r.code in :roleCodes")
    List<String> findCodesByRoleCodes(@Param("roleCodes") Collection<String> roleCodes);
}
