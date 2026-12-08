package com.truncgil.isg.notification.application;

import com.truncgil.isg.notification.domain.NotificationType;
import com.truncgil.isg.sla.SlaThresholdReached;
import com.truncgil.isg.user.UserDirectory;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.stereotype.Component;

/**
 * SLA thresholds to notifications by escalation level (implementation plan, section 5.5):
 * level 1 to the unit managers, level 2 also to the OHS specialists, level 3 to the executives.
 */
@Component
class EscalationNotifications {

    static final String EXECUTIVE_ROLE = "EXECUTIVE";

    private final Notifier notifier;
    private final UserDirectory directory;

    EscalationNotifications(Notifier notifier, UserDirectory directory) {
        this.notifier = notifier;
        this.directory = directory;
    }

    @ApplicationModuleListener
    void on(SlaThresholdReached e) {
        notifier.send(recipients(e), null, Message.aboutWorkOrder(NotificationType.SLA_THRESHOLD,
                e.woNo() + " " + headline(e.threshold()),
                "Öncelik " + e.priority() + ", eskalasyon kademesi " + e.level() + ".",
                e.workOrderId()));
    }

    private Set<UUID> recipients(SlaThresholdReached e) {
        Set<UUID> recipients = new HashSet<>();
        if (e.level() >= 3) {
            recipients.addAll(directory.activeUsersWithRole(EXECUTIVE_ROLE));
            return recipients;
        }
        recipients.addAll(directory.activeUnitManagers(e.unitId()));
        if (e.level() == 2) {
            recipients.addAll(
                    directory.activeUsersWithPermission(WorkOrderNotifications.VERIFY_PERMISSION));
        }
        return recipients;
    }

    static String headline(String threshold) {
        return switch (threshold) {
            case "RESPONSE_WARNING" -> "müdahale süresi dolmak üzere";
            case "RESPONSE_BREACH" -> "müdahale süresi aşıldı";
            case "RESOLUTION_BREACH" -> "çözüm süresi aşıldı";
            case "RESOLUTION_CRITICAL" -> "çözüm süresi iki katına ulaştı";
            default -> "termin uyarısı";
        };
    }
}
