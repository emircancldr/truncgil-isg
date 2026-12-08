package com.truncgil.isg.workorder.application;

import com.truncgil.isg.shared.domain.Priority;
import com.truncgil.isg.workorder.domain.WorkOrder;
import com.truncgil.isg.workorder.domain.WorkOrderStatus;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/** Work order search within the caller's scope. Implemented by the JPA repository. */
public interface WorkOrderQueries {

    /**
     * @param all true for users who see every work order
     * @param unitIds units whose work orders the user sees (never empty; use a placeholder)
     * @param userId work orders assigned to this user are always visible to them
     */
    Page<WorkOrder> search(boolean all, Collection<UUID> unitIds, UUID userId,
            WorkOrderStatus status, UUID unitId, Priority priority, UUID assigneeId,
            boolean overdue, Instant now, Pageable pageable);

    /** See {@link com.truncgil.isg.workorder.WorkOrderDeadlines#candidates}. */
    List<WorkOrder> deadlineCandidates(Instant responseHorizon, Instant now);
}
