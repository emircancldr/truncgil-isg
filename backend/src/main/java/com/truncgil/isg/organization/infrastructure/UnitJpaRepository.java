package com.truncgil.isg.organization.infrastructure;

import com.truncgil.isg.organization.domain.Unit;
import com.truncgil.isg.organization.domain.UnitRepository;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface UnitJpaRepository extends JpaRepository<Unit, UUID>, UnitRepository {
}
