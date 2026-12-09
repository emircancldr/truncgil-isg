package com.truncgil.isg.analytics.infrastructure;

import static com.truncgil.isg.analytics.infrastructure.AnalyticsSql.OPEN;
import static com.truncgil.isg.analytics.infrastructure.AnalyticsSql.OVERDUE;

import com.truncgil.isg.report.ReportSubmitted;
import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.Gauge;
import io.micrometer.core.instrument.MeterRegistry;
import java.time.Clock;
import java.util.concurrent.atomic.AtomicLong;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Business metrics for Prometheus (implementation plan, section 14.3): open and overdue work
 * orders, refreshed every minute so a scrape never runs a query, and submitted reports.
 */
@Component
class OperationalMetrics {

    private static final String COUNTS = "SELECT count(*) AS open, count(*) FILTER (WHERE "
            + OVERDUE + ") AS overdue FROM work_order w WHERE " + OPEN;

    private final JdbcClient jdbc;
    private final Clock clock;
    private final AtomicLong open = new AtomicLong();
    private final AtomicLong overdue = new AtomicLong();
    private final Counter reports;

    OperationalMetrics(JdbcClient jdbc, Clock clock, MeterRegistry registry) {
        this.jdbc = jdbc;
        this.clock = clock;
        Gauge.builder("isg.work.orders.open", open, AtomicLong::get)
                .description("Work orders that are not closed or cancelled")
                .register(registry);
        Gauge.builder("isg.work.orders.overdue", overdue, AtomicLong::get)
                .description("Open work orders past their response or resolution due date")
                .register(registry);
        reports = Counter.builder("isg.reports.submitted")
                .description("Hazard reports submitted since the start")
                .register(registry);
    }

    @Scheduled(fixedDelayString = "${isg.analytics.metrics-refresh:PT1M}")
    void refresh() {
        jdbc.sql(COUNTS).param("now", AnalyticsSql.timestamp(clock.instant()))
                .query(rs -> {
                    open.set(rs.getLong("open"));
                    overdue.set(rs.getLong("overdue"));
                });
    }

    @TransactionalEventListener
    void on(ReportSubmitted event) {
        reports.increment();
    }
}
