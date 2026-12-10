package com.truncgil.isg.notification.api;

import com.truncgil.isg.notification.application.NotificationCenter;
import com.truncgil.isg.notification.application.NotificationView;
import com.truncgil.isg.shared.application.CurrentUserProvider;
import com.truncgil.isg.shared.application.CursorPage;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/**
 * The signed-in user's notification center, newest first: pass the {@code nextCursor} of a page
 * as {@code before} to get older notifications. New notifications also arrive live on
 * {@code /stream}.
 */
@RestController
@RequestMapping("/api/v1/me/notifications")
@Tag(name = "Me: notifications", description = "Notification center and live stream")
class MyNotificationsController {

    private final NotificationCenter center;
    private final NotificationStreams streams;
    private final CurrentUserProvider currentUser;

    MyNotificationsController(NotificationCenter center, NotificationStreams streams,
            CurrentUserProvider currentUser) {
        this.center = center;
        this.streams = streams;
        this.currentUser = currentUser;
    }

    /** Number of unread notifications, for the badge. */
    record UnreadCount(long count) {
    }

    /** How many notifications changed. */
    record Updated(int updated) {
    }

    @GetMapping
    @Operation(operationId = "listNotifications",
            summary = "My notifications, newest first; unread=true for unread ones only")
    CursorPage<NotificationView> list(@RequestParam(required = false) UUID before,
            @RequestParam(defaultValue = "false") boolean unread,
            @RequestParam(defaultValue = "50") int limit) {
        return center.list(before, unread, limit);
    }

    @GetMapping("/unread-count")
    @Operation(operationId = "getUnreadNotificationCount")
    UnreadCount unreadCount() {
        return new UnreadCount(center.unreadCount());
    }

    @PostMapping("/{id}/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(operationId = "markNotificationRead", summary = "Mark one of my notifications read")
    void markRead(@PathVariable UUID id) {
        center.markRead(id);
    }

    @PostMapping("/read-all")
    @Operation(operationId = "markAllNotificationsRead", summary = "Mark all my notifications read")
    Updated markAllRead() {
        return new Updated(center.markAllRead());
    }

    /**
     * Server-sent events: {@code ready} with the unread count, then one {@code notification}
     * event per new notification, its id being the notification id. A client reconnecting with
     * {@code Last-Event-ID} first receives what it missed (up to 100).
     */
    @GetMapping(path = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    @Operation(operationId = "streamNotifications",
            summary = "Live stream of my new notifications (SSE)")
    SseEmitter stream(@RequestHeader(value = "Last-Event-ID", required = false) UUID lastId) {
        UUID me = currentUser.require().id();
        List<NotificationView> missed = lastId == null ? List.of() : center.since(me, lastId);
        return streams.open(me, center.unreadCount(me), missed);
    }
}
