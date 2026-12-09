package com.truncgil.isg.media.application;

import com.truncgil.isg.media.AttachmentInfo;
import com.truncgil.isg.media.Attachments;
import com.truncgil.isg.media.domain.Attachment;
import com.truncgil.isg.media.domain.AttachmentPurpose;
import com.truncgil.isg.media.domain.AttachmentRepository;
import com.truncgil.isg.media.domain.AttachmentStatus;
import com.truncgil.isg.shared.domain.BusinessRuleException;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
class AttachmentsService implements Attachments {

    private final AttachmentRepository attachments;
    private final ObjectStorage storage;

    AttachmentsService(AttachmentRepository attachments, ObjectStorage storage) {
        this.attachments = attachments;
        this.storage = storage;
    }

    @Override
    public List<AttachmentInfo> linkToReport(UUID reportId, UUID ownerId,
            Collection<UUID> attachmentIds) {
        return usable(ownerId, attachmentIds, AttachmentPurpose.REPORT).stream().map(a -> {
            a.linkToReport(reportId);
            return info(a, false);
        }).toList();
    }

    @Override
    public List<AttachmentInfo> linkToWorkOrder(UUID workOrderId, UUID ownerId,
            Collection<UUID> attachmentIds) {
        return usable(ownerId, attachmentIds, AttachmentPurpose.EVIDENCE).stream().map(a -> {
            a.linkToWorkOrder(workOrderId);
            return info(a, false);
        }).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<AttachmentInfo> forWorkOrder(UUID workOrderId) {
        return attachments.findByWorkOrderIdOrderByCreatedAtAsc(workOrderId).stream()
                .map(a -> info(a, true)).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<byte[]> thumbnail(UUID attachmentId) {
        return attachments.findById(attachmentId)
                .filter(a -> a.getStatus() == AttachmentStatus.LINKED)
                .map(Attachment::getThumbnailKey)
                .map(this::read);
    }

    private byte[] read(String key) {
        Path file = storage.download(key);
        try {
            return Files.readAllBytes(file);
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        } finally {
            deleteQuietly(file);
        }
    }

    private static void deleteQuietly(Path file) {
        try {
            Files.deleteIfExists(file);
        } catch (IOException ignored) {
            // A left-over temporary file is harmless; the operating system clears the folder.
        }
    }

    /** Checked, unlinked uploads of the owner with the purpose, in the order of the ids. */
    private List<Attachment> usable(UUID ownerId, Collection<UUID> attachmentIds,
            AttachmentPurpose purpose) {
        List<UUID> ids = attachmentIds.stream().distinct().toList();
        if (ids.isEmpty()) {
            return List.of();
        }
        Map<UUID, Attachment> found = attachments.lockAllByIdIn(ids).stream()
                .collect(Collectors.toMap(Attachment::getId, Function.identity()));
        for (UUID id : ids) {
            Attachment attachment = found.get(id);
            if (attachment == null || !attachment.getUploadedBy().equals(ownerId)
                    || attachment.getPurpose() != purpose
                    || attachment.getStatus() != AttachmentStatus.READY) {
                throw new BusinessRuleException("INVALID_ATTACHMENT", "Attachment " + id
                        + " cannot be used: upload and complete it first, and use it only once.");
            }
        }
        return ids.stream().map(found::get).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<AttachmentInfo> forReport(UUID reportId) {
        return attachments.findByReportIdOrderByCreatedAtAsc(reportId).stream()
                .map(a -> info(a, true)).toList();
    }

    private AttachmentInfo info(Attachment a, boolean withUrls) {
        return new AttachmentInfo(a.getId(), a.kind(), a.getMimeType(), a.getSizeBytes(),
                a.getDurationSec(), a.getSha256(),
                withUrls ? storage.presignDownload(a.getStorageKey(),
                        UploadService.SIGNED_URL_VALIDITY) : null,
                withUrls && a.getThumbnailKey() != null
                        ? storage.presignDownload(a.getThumbnailKey(),
                                UploadService.SIGNED_URL_VALIDITY)
                        : null,
                a.getCreatedAt());
    }
}
