package com.truncgil.isg.demo.infrastructure;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.util.StreamUtils;

/**
 * Loads {@code db/demo/demo-data.sql} once, on the first start with the {@code demo} profile:
 * a site coded DEMO means the data is already there. All 40 demo users get the password from
 * {@code DEMO_PASSWORD}, which is required, so no known password ships with the code.
 */
@Component
@Profile("demo")
class DemoDataLoader implements ApplicationRunner {

    static final String SCRIPT = "db/demo/demo-data.sql";
    static final String DEMO_DOMAIN = "@ornek-fabrika.test";
    private static final Logger LOG = LoggerFactory.getLogger(DemoDataLoader.class);

    private final JdbcTemplate jdbcTemplate;
    private final JdbcClient jdbc;
    private final TransactionTemplate transactions;
    private final PasswordEncoder passwords;
    private final String password;

    DemoDataLoader(JdbcTemplate jdbcTemplate, JdbcClient jdbc, TransactionTemplate transactions,
            PasswordEncoder passwords, @Value("${isg.demo.password:}") String password) {
        this.jdbcTemplate = jdbcTemplate;
        this.jdbc = jdbc;
        this.transactions = transactions;
        this.passwords = passwords;
        this.password = password;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (password.length() < 10) {
            throw new IllegalStateException(
                    "The demo profile needs DEMO_PASSWORD with at least 10 characters.");
        }
        boolean present = jdbc.sql("SELECT EXISTS (SELECT 1 FROM site WHERE code = 'DEMO')")
                .query(Boolean.class).single();
        if (present) {
            LOG.info("Demo data is already loaded.");
            return;
        }
        String script = read();
        String hash = passwords.encode(password);
        transactions.executeWithoutResult(status -> {
            jdbcTemplate.execute(script);
            jdbc.sql("UPDATE app_user SET password_hash = :hash "
                            + "WHERE password_hash = '!' AND email LIKE :domain")
                    .param("hash", hash)
                    .param("domain", "%" + DEMO_DOMAIN)
                    .update();
        });
        LOG.info("Demo data loaded: 40 users, 150 reports and their work orders.");
    }

    private static String read() {
        try (var in = new ClassPathResource(SCRIPT).getInputStream()) {
            return StreamUtils.copyToString(in, StandardCharsets.UTF_8);
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }
}
