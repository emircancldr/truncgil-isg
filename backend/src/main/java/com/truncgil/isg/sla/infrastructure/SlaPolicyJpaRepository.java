package com.truncgil.isg.sla.infrastructure;

import com.truncgil.isg.sla.domain.SlaPolicy;
import com.truncgil.isg.sla.domain.SlaPolicyRepository;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface SlaPolicyJpaRepository extends JpaRepository<SlaPolicy, UUID>, SlaPolicyRepository {
}
