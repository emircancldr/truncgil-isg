package com.truncgil.isg.sla.application;

import com.truncgil.isg.sla.SlaThresholdReached;
import com.truncgil.isg.sla.domain.SlaPolicyRepository;
import com.truncgil.isg.sla.domain.SlaThreshold;
import com.truncgil.isg.workorder.Deadline;
import com.truncgil.isg.workorder.WorkOrderDeadlines;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import net.javacrumbs.shedlock.spring.annotation.SchedulerLock;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Every minute finds work orders that crossed an escalation threshold, records each threshold
 * once in {@code sla_event} and publishes {@link SlaThresholdReached}. Runs on one instance at a
 * time; a threshold missed while the application was down is caught up on the next run.
 */
@Component
public class EscalationJob {

    private static final Logger LOG = LoggerFactory.getLogger(EscalationJob.class);

    private final WorkOrderDeadlines deadlines;
    private final SlaPolicyRepository policies;
    private final SlaEventLog eventLog;
    private final ApplicationEventPublisher events;
    private final TransactionTemplate transactions;
    private final Clock clock;

    EscalationJob(WorkOrderDeadlines deadlines, SlaPolicyRepository policies, SlaEventLog eventLog,
            ApplicationEventPublisher events, TransactionTemplate transactions, Clock clock) {
        this.deadlines = deadlines;
        this.policies = policies;
        this.eventLog = eventLog;
        this.events = events;
        this.transactions = transactions;
        this.clock = clock;
    }

    @Scheduled(cron = "${isg.sla.escalation-cron:0 * * * * *}", zone = "UTC")
    @SchedulerLock(name = "sla-escalation", lockAtMostFor = "PT50S")
    public void run() {
        scan(clock.instant());
    }

    /**
     * Checks every candidate against every threshold at the given moment.
     *
     * @return how many thresholds were newly recorded
     */
    public int scan(Instant now) {
        // Level 1 comes when a quarter of the response time is left, so work orders whose
        // response is due within a quarter of the longest response time are candidates.
        Duration quarter = Duration.ofMinutes(policies.findLongestResponseMinutes()).dividedBy(4);
        int recorded = 0;
        for (Deadline deadline : deadlines.candidates(now.plus(quarter), now)) {
            for (SlaThreshold threshold : SlaThreshold.values()) {
                Optional<Instant> crossedAt = threshold.crossed(deadline, now);
                if (crossedAt.isPresent() && record(deadline, threshold, crossedAt.get(), now)) {
                    recorded++;
                }
            }
        }
        if (recorded > 0) {
            LOG.info("Recorded {} new SLA thresholds", recorded);
        }
        return recorded;
    }

    private boolean record(Deadline d, SlaThreshold threshold, Instant crossedAt, Instant now) {
        Instant dueAt = threshold.name().startsWith("RESPONSE")
                ? d.responseDueAt()
                : d.resolutionDueAt();
        Boolean recorded = transactions.execute(status -> {
            if (!eventLog.recordOnce(d.workOrderId(), threshold.name(), threshold.level(), dueAt,
                    now)) {
                return false;
            }
            events.publishEvent(new SlaThresholdReached(d.workOrderId(), d.woNo(), d.unitId(),
                    d.priority(), threshold.name(), threshold.level(), dueAt, crossedAt, now));
            return true;
        });
        return Boolean.TRUE.equals(recorded);
    }
}
