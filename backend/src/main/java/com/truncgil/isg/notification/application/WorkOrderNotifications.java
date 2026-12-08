package com.truncgil.isg.notification.application;

import com.truncgil.isg.notification.domain.NotificationType;
import com.truncgil.isg.user.UserDirectory;
import com.truncgil.isg.workorder.WorkOrderAssigned;
import com.truncgil.isg.workorder.WorkOrderCreated;
import com.truncgil.isg.workorder.WorkOrderReopened;
import com.truncgil.isg.workorder.WorkOrderRerouted;
import com.truncgil.isg.workorder.WorkOrderResolved;
import com.truncgil.isg.workorder.WorkOrderReturned;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.stereotype.Component;

/**
 * Work order events to notifications (implementation plan, section 5.6): unit managers hear about
 * new and rerouted work, staff about assignments, OHS about returned and finished work, and the
 * assignee and managers about work sent back.
 */
@Component
class WorkOrderNotifications {

    static final String VERIFY_PERMISSION = "workorder.verify";

    private final Notifier notifier;
    private final UserDirectory directory;

    WorkOrderNotifications(Notifier notifier, UserDirectory directory) {
        this.notifier = notifier;
        this.directory = directory;
    }

    @ApplicationModuleListener
    void on(WorkOrderCreated e) {
        notifier.send(directory.activeUnitManagers(e.unitId()), null,
                Message.aboutWorkOrder(NotificationType.WORK_ORDER_CREATED,
                        "Yeni iş emri " + e.woNo(), "Biriminize " + e.priority()
                                + " öncelikli bir iş emri açıldı. Lütfen personel atayın.",
                        e.workOrderId()));
    }

    @ApplicationModuleListener
    void on(WorkOrderRerouted e) {
        notifier.send(directory.activeUnitManagers(e.toUnitId()), e.reroutedBy(),
                Message.aboutWorkOrder(NotificationType.WORK_ORDER_REROUTED,
                        e.woNo() + " biriminize yönlendirildi",
                        "İş emri biriminize yönlendirildi. Lütfen personel atayın.",
                        e.workOrderId()));
    }

    @ApplicationModuleListener
    void on(WorkOrderAssigned e) {
        notifier.send(List.of(e.assigneeId()), e.assignedBy(),
                Message.aboutWorkOrder(NotificationType.WORK_ORDER_ASSIGNED,
                        e.woNo() + " size atandı",
                        "Size yeni bir iş atandı. Sahaya çıktığınızda işi başlatın.",
                        e.workOrderId()));
    }

    @ApplicationModuleListener
    void on(WorkOrderReturned e) {
        notifier.send(directory.activeUsersWithPermission(VERIFY_PERMISSION), e.returnedBy(),
                Message.aboutWorkOrder(NotificationType.WORK_ORDER_RETURNED,
                        e.woNo() + " İSG'ye iade edildi", "Gerekçe: " + e.reason(),
                        e.workOrderId()));
    }

    @ApplicationModuleListener
    void on(WorkOrderResolved e) {
        notifier.send(directory.activeUsersWithPermission(VERIFY_PERMISSION), e.assigneeId(),
                Message.aboutWorkOrder(NotificationType.WORK_ORDER_RESOLVED,
                        e.woNo() + " doğrulama bekliyor",
                        "Birim işi tamamladı. Sahada kontrol edip kaydı kapatın.",
                        e.workOrderId()));
    }

    @ApplicationModuleListener
    void on(WorkOrderReopened e) {
        Set<UUID> recipients = new HashSet<>(directory.activeUnitManagers(e.unitId()));
        recipients.add(e.assigneeId());
        notifier.send(recipients, e.reopenedBy(),
                Message.aboutWorkOrder(NotificationType.WORK_ORDER_REOPENED,
                        e.woNo() + " geri gönderildi", "Gerekçe: " + e.reason(),
                        e.workOrderId()));
    }
}
