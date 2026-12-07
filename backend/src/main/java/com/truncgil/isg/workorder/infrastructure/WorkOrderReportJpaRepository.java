package com.truncgil.isg.workorder.infrastructure;

import com.truncgil.isg.workorder.domain.WorkOrderReport;
import com.truncgil.isg.workorder.domain.WorkOrderReportId;
import com.truncgil.isg.workorder.domain.WorkOrderReportRepository;
import org.springframework.data.jpa.repository.JpaRepository;

interface WorkOrderReportJpaRepository extends JpaRepository<WorkOrderReport, WorkOrderReportId>,
        WorkOrderReportRepository {
}
