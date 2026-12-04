package com.truncgil.isg.media.application;

import com.truncgil.isg.media.domain.Attachment;
import com.truncgil.isg.media.domain.AttachmentRepository;
import java.time.Clock;
import java.time.Duration;
import java.util.List;
import net.javacrumbs.shedlock.spring.annotation.SchedulerLock;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Every hour deletes uploads that were not linked to a report or work order within 24 hours.
 * The record goes first and only while it is still unlinked, so a file linked at the last
 * moment is kept; then the file and thumbnail are deleted. Runs on one instance at a time.
 */
@Component
public class AttachmentCleanup {

    static final Duration MAX_UNLINKED_AGE = Duration.ofHours(24);
    private static final int BATCH_SIZE = 500;
    private static final Logger LOG = LoggerFactory.getLogger(AttachmentCleanup.class);

    private final AttachmentRepository attachments;
    private final ObjectStorage storage;
    private final TransactionTemplate transactions;
    private final Clock clock;

    AttachmentCleanup(AttachmentRepository attachments, ObjectStorage storage,
            TransactionTemplate transactions, Clock clock) {
        this.attachments = attachments;
        this.storage = storage;
        this.transactions = transactions;
        this.clock = clock;
    }

    @Scheduled(cron = "${isg.media.cleanup-cron:0 0 * * * *}", zone = "UTC")
    @SchedulerLock(name = "attachment-cleanup")
    public void deleteOrphans() {
        int deleted = 0;
        List<Attachment> batch;
        do {
            batch = attachments.findUnlinkedCreatedBefore(clock.instant().minus(MAX_UNLINKED_AGE));
            for (Attachment attachment : batch) {
                Integer rows = transactions.execute(
                        status -> attachments.deleteIfUnlinked(attachment.getId()));
                if (rows != null && rows == 1) {
                    storage.delete(attachment.getStorageKey());
                    storage.delete(attachment.thumbnailKeyToUse());
                    deleted++;
                }
            }
        } while (batch.size() == BATCH_SIZE);
        if (deleted > 0) {
            LOG.info("Deleted {} uploads that were never linked", deleted);
        }
    }
}
