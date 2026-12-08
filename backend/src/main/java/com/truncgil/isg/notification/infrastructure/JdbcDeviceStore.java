package com.truncgil.isg.notification.infrastructure;

import com.truncgil.isg.notification.application.DeviceStore;
import com.truncgil.isg.notification.domain.Platform;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/**
 * Devices in {@code user_device} (created with the session tables, where refresh tokens point to
 * them). The unique push token makes registration an upsert.
 */
@Component
class JdbcDeviceStore implements DeviceStore {

    private final JdbcClient jdbc;

    JdbcDeviceStore(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public DeviceView register(UUID userId, Platform platform, String pushToken,
            String appVersion, Instant now) {
        return jdbc.sql("""
                        INSERT INTO user_device (user_id, platform, push_token, app_version,
                                                 last_seen_at, created_at)
                        VALUES (:userId, :platform, :token, :appVersion, :now, :now)
                        ON CONFLICT (push_token) DO UPDATE
                            SET user_id = excluded.user_id, platform = excluded.platform,
                                app_version = excluded.app_version,
                                last_seen_at = excluded.last_seen_at
                        RETURNING id, platform, app_version, last_seen_at""")
                .param("userId", userId)
                .param("platform", platform.name())
                .param("token", pushToken)
                .param("appVersion", appVersion)
                .param("now", Timestamp.from(now))
                .query(JdbcDeviceStore::view)
                .single();
    }

    @Override
    public boolean remove(UUID userId, UUID deviceId) {
        return jdbc.sql("DELETE FROM user_device WHERE id = :id AND user_id = :userId")
                .param("id", deviceId)
                .param("userId", userId)
                .update() == 1;
    }

    @Override
    public void removeById(UUID deviceId) {
        jdbc.sql("DELETE FROM user_device WHERE id = :id").param("id", deviceId).update();
    }

    private static DeviceView view(ResultSet rs, int row) throws SQLException {
        return new DeviceView(rs.getObject("id", UUID.class),
                Platform.valueOf(rs.getString("platform")), rs.getString("app_version"),
                rs.getTimestamp("last_seen_at").toInstant());
    }
}
