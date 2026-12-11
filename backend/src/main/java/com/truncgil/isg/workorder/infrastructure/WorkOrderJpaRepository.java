package com.truncgil.isg.workorder.infrastructure;

import com.truncgil.isg.shared.domain.Priority;
import com.truncgil.isg.workorder.application.WorkOrderQueries;
import com.truncgil.isg.workorder.domain.WorkOrder;
import com.truncgil.isg.workorder.domain.WorkOrderRepository;
import com.truncgil.isg.workorder.domain.WorkOrderStatus;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface WorkOrderJpaRepository
        extends JpaRepository<WorkOrder, UUID>, WorkOrderRepository, WorkOrderQueries {

    String OPEN = "w.status not in (com.truncgil.isg.workorder.domain.WorkOrderStatus.CLOSED, "
            + "com.truncgil.isg.workorder.domain.WorkOrderStatus.CANCELLED)";

    @Override
    @Query("""
            select w from WorkOrder w
            where (:all = true or w.unitId in :unitIds or w.assigneeId = :userId)
              and w.status in :statuses
              and (:unitId is null or w.unitId = :unitId)
              and (:priority is null or w.priority = :priority)
              and (:assigneeId is null or w.assigneeId = :assigneeId)
              and (lower(w.woNo) like :pattern escape '\\'
                   or lower(w.title) like :pattern escape '\\')
              and (:overdue = false or (""" + OPEN + """
                    and ((w.startedAt is null and w.responseDueAt < :now)
                      or (w.resolvedAt is null and w.resolutionDueAt < :now))))""")
    Page<WorkOrder> search(@Param("all") boolean all, @Param("unitIds") Collection<UUID> unitIds,
            @Param("userId") UUID userId,
            @Param("statuses") Collection<WorkOrderStatus> statuses,
            @Param("unitId") UUID unitId, @Param("priority") Priority priority,
            @Param("assigneeId") UUID assigneeId, @Param("overdue") boolean overdue,
            @Param("pattern") String pattern, @Param("now") Instant now, Pageable pageable);

    /** Both branches match a partial due date index (status not closed or cancelled). */
    @Override
    @Query("select w from WorkOrder w where " + OPEN + """
              and ((w.startedAt is null and w.responseDueAt <= :horizon)
                or (w.resolvedAt is null and w.resolutionDueAt <= :now))""")
    List<WorkOrder> deadlineCandidates(@Param("horizon") Instant responseHorizon,
            @Param("now") Instant now);
}
