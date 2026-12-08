package com.truncgil.isg.notification.application;

import com.truncgil.isg.shared.application.CurrentUserProvider;
import com.truncgil.isg.shared.application.CursorPage;
import com.truncgil.isg.shared.domain.NotFoundException;
import java.time.Clock;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * The signed-in user's notification center: newest first, paged with a cursor. Users only ever
 * see and change their own notifications; anyone else's answers 404.
 */
@Service
@Transactional
public class NotificationCenter {

    public static final int MAX_PAGE = 100;
    static final int MAX_REPLAY = 100;

    private final NotificationStore store;
    private final CurrentUserProvider currentUser;
    private final Clock clock;

    NotificationCenter(NotificationStore store, CurrentUserProvider currentUser, Clock clock) {
        this.store = store;
        this.currentUser = currentUser;
        this.clock = clock;
    }

    /** Pass the {@code nextCursor} of a page as {@code before} to get older notifications. */
    @Transactional(readOnly = true)
    public CursorPage<NotificationView> list(UUID before, boolean unreadOnly, int limit) {
        int size = Math.clamp(limit, 1, MAX_PAGE);
        return CursorPage.of(store.list(me(), before, unreadOnly, size + 1), size,
                n -> n.id().toString());
    }

    @Transactional(readOnly = true)
    public long unreadCount() {
        return store.unreadCount(me());
    }

    /** Marks one notification read; reading it again changes nothing. */
    public void markRead(UUID id) {
        UUID me = me();
        store.find(me, id).orElseThrow(() -> new NotFoundException("Notification", id));
        store.markRead(me, id, clock.instant());
    }

    /** @return how many notifications were unread */
    public int markAllRead() {
        return store.markAllRead(me(), clock.instant());
    }

    /** Notifications created after the given one, for a stream that reconnects. */
    @Transactional(readOnly = true)
    public List<NotificationView> since(UUID userId, UUID afterId) {
        return store.since(userId, afterId, MAX_REPLAY);
    }

    @Transactional(readOnly = true)
    public long unreadCount(UUID userId) {
        return store.unreadCount(userId);
    }

    private UUID me() {
        return currentUser.require().id();
    }
}
