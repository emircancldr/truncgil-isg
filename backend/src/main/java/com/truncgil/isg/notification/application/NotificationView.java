package com.truncgil.isg.notification.application;

import com.truncgil.isg.notification.domain.NotificationType;
import java.time.Instant;
import java.util.UUID;

/** A notification in the notification center; {@code readAt} is null while unread. */
public record NotificationView(UUID id, NotificationType type, String title, String body,
        UUID reportId, UUID workOrderId, Instant readAt, Instant createdAt) {
}
