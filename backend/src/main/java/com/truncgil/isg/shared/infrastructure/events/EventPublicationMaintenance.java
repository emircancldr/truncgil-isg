package com.truncgil.isg.shared.infrastructure.events;

import java.time.Duration;
import net.javacrumbs.shedlock.spring.annotation.SchedulerLock;
import org.springframework.modulith.events.CompletedEventPublications;
import org.springframework.modulith.events.EventPublication;
import org.springframework.modulith.events.FailedEventPublications;
import org.springframework.modulith.events.ResubmissionOptions;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Keeps the Spring Modulith event registry working: listeners that failed (thumbnails,
 * notifications, timeline entries, session revocation) are run again, and finished entries are
 * removed so the table does not grow without end. Publications stuck in progress are marked
 * failed by the registry's staleness check ({@code spring.modulith.events.staleness}) and then
 * retried here. Each job runs on one instance at a time.
 */
@Component
class EventPublicationMaintenance {

    /** Gives a listener in progress time to finish before it counts as failed. */
    static final Duration MIN_AGE = Duration.ofMinutes(5);
    /** After this many attempts an event stays failed for an operator to look at. */
    static final int MAX_ATTEMPTS = 10;
    static final Duration KEEP_COMPLETED = Duration.ofDays(7);
    private static final int BATCH_SIZE = 100;

    private final FailedEventPublications failed;
    private final CompletedEventPublications completed;

    EventPublicationMaintenance(FailedEventPublications failed,
            CompletedEventPublications completed) {
        this.failed = failed;
        this.completed = completed;
    }

    @Scheduled(fixedDelayString = "${isg.events.resubmit-interval:PT5M}",
            initialDelayString = "${isg.events.resubmit-interval:PT5M}")
    @SchedulerLock(name = "event-resubmission", lockAtMostFor = "PT4M")
    public void resubmitFailed() {
        failed.resubmit(ResubmissionOptions.defaults()
                .withMinAge(MIN_AGE)
                .withBatchSize(BATCH_SIZE)
                .withFilter(EventPublicationMaintenance::retryable));
    }

    @Scheduled(cron = "${isg.events.cleanup-cron:0 30 3 * * *}", zone = "UTC")
    @SchedulerLock(name = "event-publication-cleanup")
    public void deleteCompleted() {
        completed.deletePublicationsOlderThan(KEEP_COMPLETED);
    }

    static boolean retryable(EventPublication publication) {
        return publication.getCompletionAttempts() < MAX_ATTEMPTS;
    }
}
