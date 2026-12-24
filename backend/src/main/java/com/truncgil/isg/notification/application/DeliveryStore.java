package com.truncgil.isg.notification.application;

import com.truncgil.isg.notification.domain.NotificationType;
import com.truncgil.isg.notification.domain.Platform;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** Push and e-mail deliveries waiting to be sent. Implemented with SQL. */
public interface DeliveryStore {

    /**
     * Takes up to {@code limit} due deliveries and hides them until {@code leaseUntil}, so a
     * parallel run does not send them again. A delivery left behind by a crash comes back when
     * the lease ends.
     */
    List<DueDelivery> claimDue(Instant now, Instant leaseUntil, int limit);

    void markSent(UUID id, Instant now);

    void markRetry(UUID id, String error, Instant nextAttemptAt);

    void markFailed(UUID id, String error);

    void markSkipped(UUID id, String reason);

    /**
     * A delivery to send.
     *
     * @param channel PUSH or EMAIL
     * @param platform and {@code pushToken} are null for e-mail and for a removed device
     * @param attemptCount attempts made before this one
     */
    record DueDelivery(UUID id, String channel, UUID deviceId, Platform platform,
            String pushToken, int attemptCount, UUID recipientId, NotificationType type,
            String title, String body, UUID reportId, UUID workOrderId, UUID notificationId) {
    }
}
