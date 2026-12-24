package com.truncgil.isg.notification.infrastructure;

import com.truncgil.isg.notification.application.DeliveryStore;
import com.truncgil.isg.notification.domain.NotificationType;
import com.truncgil.isg.notification.domain.Platform;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/**
 * Delivery queue in plain SQL. Claiming moves {@code next_attempt_at} forward in the same
 * statement that locks the rows ({@code FOR UPDATE SKIP LOCKED}), so two runs never take the
 * same delivery.
 */
@Component
class JdbcDeliveryStore implements DeliveryStore {

    private final JdbcClient jdbc;

    JdbcDeliveryStore(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<DueDelivery> claimDue(Instant now, Instant leaseUntil, int limit) {
        List<UUID> ids = jdbc.sql("""
                        WITH due AS (SELECT id
                                     FROM notification_delivery
                                     WHERE status = 'PENDING' AND next_attempt_at <= :now
                                     ORDER BY next_attempt_at
                                     LIMIT :limit FOR UPDATE SKIP LOCKED)
                        UPDATE notification_delivery d SET next_attempt_at = :leaseUntil
                        FROM due WHERE d.id = due.id
                        RETURNING d.id""")
                .param("now", Timestamp.from(now))
                .param("leaseUntil", Timestamp.from(leaseUntil))
                .param("limit", limit)
                .query(UUID.class)
                .list();
        if (ids.isEmpty()) {
            return List.of();
        }
        return jdbc.sql("""
                        SELECT d.id, d.channel, d.device_id, d.attempt_count, ud.platform,
                               ud.push_token, n.recipient_id, n.type, n.title, n.body,
                               n.report_id, n.work_order_id, n.id AS notification_id
                        FROM notification_delivery d
                        JOIN notification n ON n.id = d.notification_id
                        LEFT JOIN user_device ud ON ud.id = d.device_id
                        WHERE d.id = ANY (CAST(:ids AS uuid[]))
                        ORDER BY d.created_at""")
                .param("ids", ids.toArray(UUID[]::new))
                .query(JdbcDeliveryStore::row)
                .list();
    }

    @Override
    public void markSent(UUID id, Instant now) {
        jdbc.sql("""
                        UPDATE notification_delivery
                        SET status = 'SENT', attempt_count = attempt_count + 1, sent_at = :now,
                            last_error = NULL
                        WHERE id = :id""")
                .param("now", Timestamp.from(now))
                .param("id", id)
                .update();
    }

    @Override
    public void markRetry(UUID id, String error, Instant nextAttemptAt) {
        jdbc.sql("""
                        UPDATE notification_delivery
                        SET attempt_count = attempt_count + 1, last_error = :error,
                            next_attempt_at = :next
                        WHERE id = :id""")
                .param("error", error)
                .param("next", Timestamp.from(nextAttemptAt))
                .param("id", id)
                .update();
    }

    @Override
    public void markFailed(UUID id, String error) {
        finish(id, "FAILED", error, true);
    }

    @Override
    public void markSkipped(UUID id, String reason) {
        finish(id, "SKIPPED", reason, false);
    }

    private void finish(UUID id, String status, String error, boolean attempted) {
        jdbc.sql("""
                        UPDATE notification_delivery
                        SET status = :status, last_error = :error,
                            attempt_count = attempt_count + CASE WHEN :attempted THEN 1 ELSE 0 END
                        WHERE id = :id""")
                .param("status", status)
                .param("error", error)
                .param("attempted", attempted)
                .param("id", id)
                .update();
    }

    private static DueDelivery row(ResultSet rs, int row) throws SQLException {
        String platform = rs.getString("platform");
        return new DueDelivery(rs.getObject("id", UUID.class), rs.getString("channel"),
                rs.getObject("device_id", UUID.class),
                platform == null ? null : Platform.valueOf(platform),
                rs.getString("push_token"), rs.getInt("attempt_count"),
                rs.getObject("recipient_id", UUID.class),
                NotificationType.valueOf(rs.getString("type")), rs.getString("title"),
                rs.getString("body"), rs.getObject("report_id", UUID.class),
                rs.getObject("work_order_id", UUID.class),
                rs.getObject("notification_id", UUID.class));
    }
}
