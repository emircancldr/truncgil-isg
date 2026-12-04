package com.truncgil.isg.report.infrastructure;

import com.truncgil.isg.report.domain.HazardReport;
import com.truncgil.isg.report.domain.HazardReportRepository;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface HazardReportJpaRepository
        extends JpaRepository<HazardReport, UUID>, HazardReportRepository {
}
