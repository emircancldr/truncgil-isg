package com.truncgil.isg.notification.infrastructure;

import com.truncgil.isg.notification.application.Message;
import com.truncgil.isg.notification.application.NotificationCreated;
import com.truncgil.isg.notification.application.NotificationStore;
import com.truncgil.isg.notification.application.NotificationView;
import com.truncgil.isg.notification.domain.NotificationType;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/**
 * Notifications in plain SQL. One statement stores the rows of all recipients. Push deliveries
 * go to the recipients' iOS and Android devices in {@code user_device}.
 */
@Component
class JdbcNotificationStore implements NotificationStore {

    private static final String COLUMNS = """
            id, type, title, body, report_id, work_order_id, read_at, created_at""";

    private final JdbcClient jdbc;

    JdbcNotificationStore(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<NotificationCreated> insert(Collection<UUID> recipients, Message m, Instant now) {
        return jdbc.sql("""
                        INSERT INTO notification (recipient_id, type, title, body, report_id,
                                                  work_order_id, created_at)
                        SELECT r, :type, :title, :body, :reportId, :workOrderId, :now
                        FROM unnest(CAST(:recipients AS uuid[])) AS r
                        RETURNING recipient_id,\s""" + COLUMNS)
                .param("type", m.type().name())
                .param("title", m.title())
                .param("body", m.body())
                .param("reportId", m.reportId())
                .param("workOrderId", m.workOrderId())
                .param("now", Timestamp.from(now))
                .param("recipients", recipients.toArray(UUID[]::new))
                .query((rs, row) -> new NotificationCreated(
                        rs.getObject("recipient_id", UUID.class), view(rs, row)))
                .list();
    }

    @Override
    public int queuePush(Collection<UUID> notificationIds, Instant now) {
        return jdbc.sql("""
                        INSERT INTO notification_delivery (notification_id, channel, device_id,
                                                           next_attempt_at, created_at)
                        SELECT n.id, 'PUSH', d.id, :now, :now
                        FROM notification n
                        JOIN user_device d ON d.user_id = n.recipient_id
                        WHERE n.id = ANY (CAST(:ids AS uuid[]))
                          AND d.platform IN ('IOS', 'ANDROID')
                          AND d.push_token IS NOT NULL""")
                .param("now", Timestamp.from(now))
                .param("ids", notificationIds.toArray(UUID[]::new))
                .update();
    }

    @Override
    public int queueEmail(Collection<UUID> notificationIds, Instant now) {
        return jdbc.sql("""
                        INSERT INTO notification_delivery (notification_id, channel,
                                                           next_attempt_at, created_at)
                        SELECT n.id, 'EMAIL', :now, :now
                        FROM notification n
                        WHERE n.id = ANY (CAST(:ids AS uuid[]))""")
                .param("now", Timestamp.from(now))
                .param("ids", notificationIds.toArray(UUID[]::new))
                .update();
    }

    @Override
    public List<NotificationView> list(UUID recipientId, UUID beforeId, boolean unreadOnly,
            int limit) {
        return jdbc.sql("SELECT " + COLUMNS + """
                         FROM notification
                        WHERE recipient_id = :recipientId
                          AND (CAST(:before AS uuid) IS NULL OR id < CAST(:before AS uuid))
                          AND (NOT :unreadOnly OR read_at IS NULL)
                        ORDER BY id DESC
                        LIMIT :limit""")
                .param("recipientId", recipientId)
                .param("before", beforeId)
                .param("unreadOnly", unreadOnly)
                .param("limit", limit)
                .query(JdbcNotificationStore::view)
                .list();
    }

    @Override
    public List<NotificationView> since(UUID recipientId, UUID afterId, int limit) {
        return jdbc.sql("SELECT " + COLUMNS + """
                         FROM notification
                        WHERE recipient_id = :recipientId AND id > :after
                        ORDER BY id
                        LIMIT :limit""")
                .param("recipientId", recipientId)
                .param("after", afterId)
                .param("limit", limit)
                .query(JdbcNotificationStore::view)
                .list();
    }

    @Override
    public long unreadCount(UUID recipientId) {
        return jdbc.sql("""
                        SELECT count(*) FROM notification
                        WHERE recipient_id = :recipientId AND read_at IS NULL""")
                .param("recipientId", recipientId)
                .query(Long.class)
                .single();
    }

    @Override
    public Optional<NotificationView> find(UUID recipientId, UUID id) {
        return jdbc.sql("SELECT " + COLUMNS
                        + " FROM notification WHERE id = :id AND recipient_id = :recipientId")
                .param("id", id)
                .param("recipientId", recipientId)
                .query(JdbcNotificationStore::view)
                .optional();
    }

    @Override
    public void markRead(UUID recipientId, UUID id, Instant now) {
        jdbc.sql("""
                        UPDATE notification SET read_at = :now
                        WHERE id = :id AND recipient_id = :recipientId AND read_at IS NULL""")
                .param("now", Timestamp.from(now))
                .param("id", id)
                .param("recipientId", recipientId)
                .update();
    }

    @Override
    public int markAllRead(UUID recipientId, Instant now) {
        return jdbc.sql("""
                        UPDATE notification SET read_at = :now
                        WHERE recipient_id = :recipientId AND read_at IS NULL""")
                .param("now", Timestamp.from(now))
                .param("recipientId", recipientId)
                .update();
    }

    private static NotificationView view(ResultSet rs, int row) throws SQLException {
        Timestamp readAt = rs.getTimestamp("read_at");
        return new NotificationView(rs.getObject("id", UUID.class),
                NotificationType.valueOf(rs.getString("type")), rs.getString("title"),
                rs.getString("body"), rs.getObject("report_id", UUID.class),
                rs.getObject("work_order_id", UUID.class),
                readAt == null ? null : readAt.toInstant(),
                rs.getTimestamp("created_at").toInstant());
    }
}
