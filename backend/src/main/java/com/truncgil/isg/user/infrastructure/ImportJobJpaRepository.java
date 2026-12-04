package com.truncgil.isg.user.infrastructure;

import com.truncgil.isg.user.domain.ImportJob;
import com.truncgil.isg.user.domain.ImportJobRepository;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface ImportJobJpaRepository extends JpaRepository<ImportJob, UUID>, ImportJobRepository {
}
