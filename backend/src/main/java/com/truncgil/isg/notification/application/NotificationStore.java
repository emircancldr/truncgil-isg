package com.truncgil.isg.notification.application;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Notification storage. Implemented with SQL in the infrastructure layer. */
public interface NotificationStore {

    /** Stores one notification per recipient and returns them with their recipients. */
    List<NotificationCreated> insert(Collection<UUID> recipients, Message message, Instant now);

    /** Queues a push delivery for every iOS and Android device of the recipients. */
    int queuePush(Collection<UUID> notificationIds, Instant now);

    /** Queues an e-mail delivery for every notification. */
    int queueEmail(Collection<UUID> notificationIds, Instant now);

    /** Newest first, below {@code beforeId} when given. */
    List<NotificationView> list(UUID recipientId, UUID beforeId, boolean unreadOnly, int limit);

    /** Oldest first, created after {@code afterId}; used to catch up a reconnecting stream. */
    List<NotificationView> since(UUID recipientId, UUID afterId, int limit);

    long unreadCount(UUID recipientId);

    Optional<NotificationView> find(UUID recipientId, UUID id);

    void markRead(UUID recipientId, UUID id, Instant now);

    int markAllRead(UUID recipientId, Instant now);
}
