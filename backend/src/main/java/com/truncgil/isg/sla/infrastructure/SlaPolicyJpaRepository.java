package com.truncgil.isg.sla.infrastructure;

import com.truncgil.isg.sla.domain.SlaPolicy;
import com.truncgil.isg.sla.domain.SlaPolicyRepository;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface SlaPolicyJpaRepository extends JpaRepository<SlaPolicy, UUID>, SlaPolicyRepository {

    @Override
    @Query("select coalesce(max(p.responseMinutes), 0) from SlaPolicy p where p.active = true")
    int findLongestResponseMinutes();
}
