package com.truncgil.isg.notification.application;

import java.util.UUID;

/**
 * A notification was stored for a recipient. Internal to the module: the SSE stream sends it
 * to the recipient's open connections once the transaction commits.
 */
public record NotificationCreated(UUID recipientId, NotificationView notification) {
}
