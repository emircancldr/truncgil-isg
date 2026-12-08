package com.truncgil.isg.activity.application;

import com.truncgil.isg.activity.domain.Subject;
import com.truncgil.isg.report.ReportActivity;
import com.truncgil.isg.sla.SlaThresholdReached;
import com.truncgil.isg.workorder.WorkOrderActivity;
import java.util.Map;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Writes every report and work order change and every SLA threshold into the timeline, right
 * after the change commits and on the same thread, so entries keep the order of the changes
 * (background listeners could store two quick changes the other way round). A failed write does
 * not undo the change; the event stays in the event registry and is retried.
 */
@Component
class TimelineRecorder {

    private final ActivityStore store;

    TimelineRecorder(ActivityStore store) {
        this.store = store;
    }

    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    void on(WorkOrderActivity e) {
        store.append(Subject.workOrder(e.workOrderId()), e.actorId(), "WORK_ORDER_" + e.action(),
                e.fromStatus(), e.toStatus(), e.details(), e.occurredAt());
    }

    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    void on(ReportActivity e) {
        store.append(Subject.report(e.reportId()), e.actorId(), "REPORT_" + e.action(),
                e.fromStatus(), e.toStatus(), e.details(), e.occurredAt());
    }

    /** Placed at the moment it was noticed, so it never appears before the work order itself. */
    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    void on(SlaThresholdReached e) {
        store.append(Subject.workOrder(e.workOrderId()), null, "SLA_" + e.threshold(), null, null,
                Map.of("level", Integer.toString(e.level()), "dueAt", e.dueAt().toString(),
                        "crossedAt", e.crossedAt().toString()), e.detectedAt());
    }
}
