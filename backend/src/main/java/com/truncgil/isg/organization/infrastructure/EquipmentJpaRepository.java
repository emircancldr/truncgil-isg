package com.truncgil.isg.organization.infrastructure;

import com.truncgil.isg.organization.domain.Equipment;
import com.truncgil.isg.organization.domain.EquipmentRepository;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface EquipmentJpaRepository extends JpaRepository<Equipment, UUID>, EquipmentRepository {
}
