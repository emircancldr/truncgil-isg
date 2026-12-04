package com.truncgil.isg.shared.infrastructure.persistence;

import com.truncgil.isg.shared.application.DocumentNumbers;
import java.time.Clock;
import java.time.ZoneId;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Counts in the {@code document_counter} table. The upsert locks the counter row until the
 * calling transaction ends, so two documents never get the same number.
 */
@Component
class JdbcDocumentNumbers implements DocumentNumbers {

    private final JdbcClient jdbc;
    private final Clock clock;
    private final ZoneId businessZone;

    JdbcDocumentNumbers(JdbcClient jdbc, Clock clock,
            @Value("${isg.business-zone:Europe/Istanbul}") ZoneId businessZone) {
        this.jdbc = jdbc;
        this.clock = clock;
        this.businessZone = businessZone;
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public String next(String prefix) {
        int year = clock.instant().atZone(businessZone).getYear();
        int value = jdbc.sql("""
                        INSERT INTO document_counter (kind, year, last_value)
                        VALUES (:kind, :year, 1)
                        ON CONFLICT (kind, year)
                        DO UPDATE SET last_value = document_counter.last_value + 1
                        RETURNING last_value""")
                .param("kind", prefix)
                .param("year", year)
                .query(Integer.class)
                .single();
        return "%s-%d-%06d".formatted(prefix, year, value);
    }
}
