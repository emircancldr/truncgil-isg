package com.truncgil.isg.settings.infrastructure;

import com.truncgil.isg.settings.application.SettingStore;
import com.truncgil.isg.settings.application.StoredSetting;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** System settings in plain SQL; values are stored as JSON scalars. */
@Component
class JdbcSettingStore implements SettingStore {

    private static final String SELECT = """
            SELECT key, value::text AS value, updated_by, updated_at, version
            FROM system_setting""";

    private final JdbcClient jdbc;
    private final JsonMapper json;

    JdbcSettingStore(JdbcClient jdbc, JsonMapper json) {
        this.jdbc = jdbc;
        this.json = json;
    }

    @Override
    public List<StoredSetting> findAll() {
        return jdbc.sql(SELECT + " ORDER BY key").query(this::row).list();
    }

    @Override
    public Optional<StoredSetting> find(String key) {
        return jdbc.sql(SELECT + " WHERE key = :key").param("key", key)
                .query(this::row).optional();
    }

    @Override
    public boolean update(String key, int version, Object value, UUID updatedBy,
            Instant updatedAt) {
        return jdbc.sql("""
                        UPDATE system_setting
                        SET value = CAST(:value AS jsonb), updated_by = :updatedBy,
                            updated_at = :updatedAt, version = version + 1
                        WHERE key = :key AND version = :version""")
                .param("value", json.writeValueAsString(value))
                .param("updatedBy", updatedBy)
                .param("updatedAt", Timestamp.from(updatedAt))
                .param("key", key)
                .param("version", version)
                .update() == 1;
    }

    private StoredSetting row(ResultSet rs, int rowNum) throws SQLException {
        Timestamp updatedAt = rs.getTimestamp("updated_at");
        return new StoredSetting(rs.getString("key"), scalar(json.readTree(rs.getString("value"))),
                rs.getObject("updated_by", UUID.class), updatedAt.toInstant(),
                rs.getInt("version"));
    }

    private static Object scalar(JsonNode node) {
        if (node.isBoolean()) {
            return node.booleanValue();
        }
        if (node.isIntegralNumber()) {
            return node.intValue();
        }
        return node.asString();
    }
}
