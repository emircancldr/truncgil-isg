package com.truncgil.isg.settings.infrastructure;

import com.truncgil.isg.settings.application.CompanyLogoStore;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/** The company logo in its one-row table. */
@Component
class JdbcCompanyLogoStore implements CompanyLogoStore {

    private final JdbcClient jdbc;

    JdbcCompanyLogoStore(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Optional<byte[]> find() {
        return jdbc.sql("SELECT png FROM company_logo")
                .query((rs, row) -> rs.getBytes("png")).optional();
    }

    @Override
    public Optional<Instant> uploadedAt() {
        return jdbc.sql("SELECT updated_at FROM company_logo")
                .query((rs, row) -> rs.getTimestamp("updated_at").toInstant()).optional();
    }

    @Override
    public void save(byte[] png, UUID updatedBy, Instant at) {
        jdbc.sql("""
                        INSERT INTO company_logo (png, updated_by, updated_at)
                        VALUES (:png, :updatedBy, :at)
                        ON CONFLICT (only_row) DO UPDATE
                        SET png = excluded.png, updated_by = excluded.updated_by,
                            updated_at = excluded.updated_at""")
                .param("png", png)
                .param("updatedBy", updatedBy)
                .param("at", Timestamp.from(at))
                .update();
    }

    @Override
    public void delete() {
        jdbc.sql("DELETE FROM company_logo").update();
    }
}
