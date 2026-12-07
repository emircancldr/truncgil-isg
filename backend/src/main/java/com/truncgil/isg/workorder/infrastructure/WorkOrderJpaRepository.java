package com.truncgil.isg.workorder.infrastructure;

import com.truncgil.isg.shared.domain.Priority;
import com.truncgil.isg.workorder.application.WorkOrderQueries;
import com.truncgil.isg.workorder.domain.WorkOrder;
import com.truncgil.isg.workorder.domain.WorkOrderRepository;
import com.truncgil.isg.workorder.domain.WorkOrderStatus;
import java.util.Collection;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface WorkOrderJpaRepository
        extends JpaRepository<WorkOrder, UUID>, WorkOrderRepository, WorkOrderQueries {

    @Override
    @Query("""
            select w from WorkOrder w
            where (:all = true or w.unitId in :unitIds or w.assigneeId = :userId)
              and (:status is null or w.status = :status)
              and (:unitId is null or w.unitId = :unitId)
              and (:priority is null or w.priority = :priority)
              and (:assigneeId is null or w.assigneeId = :assigneeId)""")
    Page<WorkOrder> search(@Param("all") boolean all, @Param("unitIds") Collection<UUID> unitIds,
            @Param("userId") UUID userId, @Param("status") WorkOrderStatus status,
            @Param("unitId") UUID unitId, @Param("priority") Priority priority,
            @Param("assigneeId") UUID assigneeId, Pageable pageable);
}
