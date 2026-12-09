package com.truncgil.isg.media.domain;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Persistence port for {@link Attachment}. Implemented in the infrastructure layer. */
public interface AttachmentRepository {

    <S extends Attachment> S save(S entity);

    Optional<Attachment> findById(UUID id);

    /**
     * Loads and row-locks the attachments about to be linked, so a concurrent link of the same
     * upload waits, and the background thumbnail update is neither lost nor overwritten.
     */
    List<Attachment> lockAllByIdIn(Collection<UUID> ids);

    List<Attachment> findByReportIdOrderByCreatedAtAsc(UUID reportId);

    List<Attachment> findByWorkOrderIdOrderByCreatedAtAsc(UUID workOrderId);

    long countByUploadedByAndStatusNot(UUID uploadedBy, AttachmentStatus status);

    /** At most 500 attachments that were never linked and are older than the cutoff. */
    List<Attachment> findUnlinkedCreatedBefore(Instant cutoff);

    /**
     * Sets only the thumbnail column. The thumbnail is produced in the background while the
     * attachment may be linked to a report at the same moment; saving the whole entity there
     * would undo the link (the link itself locks the row, see {@link #lockAllByIdIn}).
     */
    int updateThumbnailKey(UUID id, String thumbnailKey);

    /** Deletes the record only if it is still unlinked; returns 1 when it was deleted. */
    int deleteIfUnlinked(UUID id);
}
