package com.truncgil.isg.sla.infrastructure;

import com.truncgil.isg.sla.application.SlaEventLog;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/** Lets the unique key on (work order, type) decide whether a threshold is new. */
@Component
class JdbcSlaEventLog implements SlaEventLog {

    private final JdbcClient jdbc;

    JdbcSlaEventLog(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public boolean recordOnce(UUID workOrderId, String threshold, int level, Instant dueAt,
            Instant occurredAt) {
        return jdbc.sql("""
                        INSERT INTO sla_event (work_order_id, type, level, due_at, occurred_at)
                        VALUES (:workOrderId, :type, :level, :dueAt, :occurredAt)
                        ON CONFLICT (work_order_id, type) DO NOTHING""")
                .param("workOrderId", workOrderId)
                .param("type", threshold)
                .param("level", level)
                .param("dueAt", Timestamp.from(dueAt))
                .param("occurredAt", Timestamp.from(occurredAt))
                .update() == 1;
    }
}
