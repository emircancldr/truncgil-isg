package com.truncgil.isg.media;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Attachment operations offered to the modules that own reports and work orders. */
public interface Attachments {

    /**
     * Links checked uploads of the owner to a report, inside the caller's transaction.
     *
     * @throws com.truncgil.isg.shared.domain.BusinessRuleException with code
     *     {@code INVALID_ATTACHMENT} when an id is unknown, belongs to someone else, is not
     *     checked yet or is already linked
     */
    List<AttachmentInfo> linkToReport(UUID reportId, UUID ownerId, Collection<UUID> attachmentIds);

    /** Attachments of a report, oldest first, with signed download and thumbnail URLs. */
    List<AttachmentInfo> forReport(UUID reportId);

    /**
     * Links checked repair evidence of the owner to a work order, inside the caller's
     * transaction. Same rules as {@link #linkToReport}, for uploads with purpose EVIDENCE.
     */
    List<AttachmentInfo> linkToWorkOrder(UUID workOrderId, UUID ownerId,
            Collection<UUID> attachmentIds);

    /** Evidence of a work order, oldest first, with signed URLs. */
    List<AttachmentInfo> forWorkOrder(UUID workOrderId);

    /**
     * The JPEG thumbnail of a linked photo, for printed forms; empty for unknown attachments,
     * videos and photos whose thumbnail is not ready yet. Callers check access to the report or
     * work order first.
     */
    Optional<byte[]> thumbnail(UUID attachmentId);
}
