package com.truncgil.isg.notification.api;

import com.truncgil.isg.notification.application.NotificationCreated;
import com.truncgil.isg.notification.application.NotificationView;
import java.io.IOException;
import java.time.Duration;
import java.util.Deque;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedDeque;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/**
 * Open SSE connections per user. A new notification is pushed to the recipient's connections
 * once its transaction commits; a comment line every 25 seconds keeps proxies from closing idle
 * connections and finds dead ones. Connections live on the instance that accepted them, so with
 * several instances a client only hears about notifications created on its own instance until a
 * shared broadcast (for example PostgreSQL LISTEN/NOTIFY) is added; the notification center
 * still lists everything.
 */
@Component
class NotificationStreams {

    static final int MAX_PER_USER = 5;

    private final Map<UUID, Deque<SseEmitter>> connections = new ConcurrentHashMap<>();
    private final Duration timeout;

    NotificationStreams(@Value("${isg.notification.stream-timeout:PT30M}") Duration timeout) {
        this.timeout = timeout;
    }

    /**
     * Opens a stream, sends a {@code ready} event with the unread count and then the
     * notifications the client missed. Old connections of the user beyond five are closed.
     */
    SseEmitter open(UUID userId, long unreadCount, List<NotificationView> missed) {
        SseEmitter emitter = new SseEmitter(timeout.toMillis());
        Deque<SseEmitter> mine = connections.computeIfAbsent(userId,
                id -> new ConcurrentLinkedDeque<>());
        mine.addLast(emitter);
        emitter.onCompletion(() -> remove(userId, emitter));
        emitter.onTimeout(emitter::complete);
        emitter.onError(ex -> remove(userId, emitter));
        while (mine.size() > MAX_PER_USER) {
            SseEmitter oldest = mine.pollFirst();
            if (oldest != null) {
                oldest.complete();
            }
        }
        send(userId, emitter, SseEmitter.event().name("ready")
                .data(Map.of("unreadCount", unreadCount), MediaType.APPLICATION_JSON));
        missed.forEach(n -> send(userId, emitter, event(n)));
        return emitter;
    }

    @TransactionalEventListener(fallbackExecution = true)
    void on(NotificationCreated created) {
        Deque<SseEmitter> mine = connections.get(created.recipientId());
        if (mine != null) {
            mine.forEach(emitter -> send(created.recipientId(), emitter,
                    event(created.notification())));
        }
    }

    @Scheduled(fixedRateString = "${isg.notification.heartbeat:PT25S}")
    void heartbeat() {
        connections.forEach((userId, mine) -> mine.forEach(emitter ->
                send(userId, emitter, SseEmitter.event().comment("keep-alive"))));
    }

    int openConnections(UUID userId) {
        Deque<SseEmitter> mine = connections.get(userId);
        return mine == null ? 0 : mine.size();
    }

    private static SseEmitter.SseEventBuilder event(NotificationView n) {
        return SseEmitter.event().id(n.id().toString()).name("notification")
                .data(n, MediaType.APPLICATION_JSON);
    }

    private void send(UUID userId, SseEmitter emitter, SseEmitter.SseEventBuilder event) {
        try {
            emitter.send(event);
        } catch (IOException | IllegalStateException ex) {
            // The client went away; forget the connection.
            remove(userId, emitter);
            emitter.completeWithError(ex);
        }
    }

    private void remove(UUID userId, SseEmitter emitter) {
        connections.computeIfPresent(userId, (id, mine) -> {
            mine.remove(emitter);
            return mine.isEmpty() ? null : mine;
        });
    }
}
