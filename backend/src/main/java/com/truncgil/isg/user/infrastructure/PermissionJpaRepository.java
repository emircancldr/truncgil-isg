package com.truncgil.isg.user.infrastructure;

import com.truncgil.isg.user.domain.Permission;
import com.truncgil.isg.user.domain.PermissionRepository;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface PermissionJpaRepository extends JpaRepository<Permission, UUID>, PermissionRepository {
}
