package com.truncgil.isg.media.domain;

import com.truncgil.isg.media.MediaKind;
import com.truncgil.isg.shared.domain.UuidV7;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Locale;
import java.util.UUID;

/**
 * A file in object storage. The client uploads it directly with a signed address; the server
 * then checks the real type, removes location metadata and records the SHA-256 hash.
 */
@Entity
@Table(name = "attachment")
public class Attachment {

    @Id
    private UUID id;

    private UUID reportId;

    private UUID workOrderId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private AttachmentPurpose purpose;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private AttachmentStatus status;

    @Column(nullable = false, updatable = false, length = 200)
    private String storageKey;

    @Column(length = 200)
    private String thumbnailKey;

    @Column(nullable = false, length = 100)
    private String mimeType;

    private long sizeBytes;

    private Short durationSec;

    @Column(length = 64)
    private String sha256;

    @Column(nullable = false, updatable = false)
    private UUID uploadedBy;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    protected Attachment() {
    }

    private Attachment(AttachmentPurpose purpose, String mimeType, long sizeBytes,
            UUID uploadedBy, Instant now) {
        this.id = UuidV7.generate();
        this.purpose = purpose;
        this.status = AttachmentStatus.PENDING;
        this.mimeType = mimeType;
        this.sizeBytes = sizeBytes;
        this.uploadedBy = uploadedBy;
        this.createdAt = now;
        this.storageKey = purpose.name().toLowerCase(Locale.ROOT) + "/" + id;
    }

    /** A new upload; the client receives a signed address for {@link #getStorageKey()}. */
    public static Attachment pending(AttachmentPurpose purpose, String mimeType, long sizeBytes,
            UUID uploadedBy, Instant now) {
        return new Attachment(purpose, mimeType, sizeBytes, uploadedBy, now);
    }

    /** The uploaded file passed the checks; values describe the file as finally stored. */
    public void markReady(String detectedMimeType, long storedSize, String sha256,
            Integer durationSec) {
        this.mimeType = detectedMimeType;
        this.sizeBytes = storedSize;
        this.sha256 = sha256;
        this.durationSec = durationSec == null ? null : durationSec.shortValue();
        this.status = AttachmentStatus.READY;
    }

    public void linkToReport(UUID reportId) {
        this.reportId = reportId;
        this.status = AttachmentStatus.LINKED;
    }

    public void linkToWorkOrder(UUID workOrderId) {
        this.workOrderId = workOrderId;
        this.status = AttachmentStatus.LINKED;
    }

    public MediaKind kind() {
        return MediaRules.kindOf(mimeType).orElseThrow();
    }

    public String thumbnailKeyToUse() {
        return "thumbnails/" + id + ".jpg";
    }

    public UUID getId() {
        return id;
    }

    public UUID getReportId() {
        return reportId;
    }

    public UUID getWorkOrderId() {
        return workOrderId;
    }

    public AttachmentPurpose getPurpose() {
        return purpose;
    }

    public AttachmentStatus getStatus() {
        return status;
    }

    public String getStorageKey() {
        return storageKey;
    }

    public String getThumbnailKey() {
        return thumbnailKey;
    }

    public String getMimeType() {
        return mimeType;
    }

    public long getSizeBytes() {
        return sizeBytes;
    }

    public Integer getDurationSec() {
        return durationSec == null ? null : durationSec.intValue();
    }

    public String getSha256() {
        return sha256;
    }

    public UUID getUploadedBy() {
        return uploadedBy;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
