package com.truncgil.isg.notification.application;

import com.truncgil.isg.notification.domain.NotificationType;
import java.util.UUID;

/** The content of a notification; at most one of the record ids is set. */
public record Message(NotificationType type, String title, String body, UUID reportId,
        UUID workOrderId) {

    static Message aboutReport(NotificationType type, String title, String body, UUID reportId) {
        return new Message(type, title, body, reportId, null);
    }

    static Message aboutWorkOrder(NotificationType type, String title, String body,
            UUID workOrderId) {
        return new Message(type, title, body, null, workOrderId);
    }
}
