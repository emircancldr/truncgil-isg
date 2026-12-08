package com.truncgil.isg.notification.application;

import com.truncgil.isg.settings.SystemSettings;
import java.time.Clock;
import java.time.Instant;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Stores a notification for each recipient, queues push and e-mail copies according to the
 * notification type and the system settings, and hands the new notifications to the SSE stream.
 * Runs inside the transaction of the event listener that calls it.
 */
@Component
class Notifier {

    private final NotificationStore notifications;
    private final SystemSettings settings;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    Notifier(NotificationStore notifications, SystemSettings settings,
            ApplicationEventPublisher events, Clock clock) {
        this.notifications = notifications;
        this.settings = settings;
        this.events = events;
        this.clock = clock;
    }

    /**
     * Sends the message to the recipients except the one who caused it.
     *
     * @param actorId the user whose action caused the event, or null
     */
    @Transactional
    public void send(Collection<UUID> recipients, UUID actorId, Message message) {
        Set<UUID> targets = new LinkedHashSet<>(recipients);
        targets.removeIf(Objects::isNull);
        if (actorId != null) {
            targets.remove(actorId);
        }
        if (targets.isEmpty()) {
            return;
        }
        Instant now = clock.instant();
        List<NotificationCreated> created = notifications.insert(targets, message, now);
        List<UUID> ids = created.stream().map(c -> c.notification().id()).toList();
        if (message.type().push() && settings.isEnabled(SystemSettings.PUSH_ENABLED)) {
            notifications.queuePush(ids, now);
        }
        if (settings.isEnabled(SystemSettings.EMAIL_ENABLED)) {
            notifications.queueEmail(ids, now);
        }
        created.forEach(events::publishEvent);
    }
}
