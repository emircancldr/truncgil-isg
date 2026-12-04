package com.truncgil.isg.media.application;

import com.truncgil.isg.media.domain.AttachmentPurpose;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.net.URI;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;

/** Request and response bodies of the upload flow. */
public final class MediaCommands {

    private MediaCommands() {
    }

    /**
     * Asks for an upload address.
     *
     * @param contentType image/jpeg, image/png, video/mp4 or video/quicktime
     */
    public record RequestUpload(
            @NotNull AttachmentPurpose purpose,
            @NotBlank String contentType,
            @Positive long sizeBytes) {
    }

    /**
     * Where and how to upload. Send the file with {@code method} to {@code uploadUrl} with
     * exactly the given headers before {@code expiresAt}, then call complete.
     */
    public record UploadTicket(UUID attachmentId, URI uploadUrl, String method,
            Map<String, String> headers, Instant expiresAt) {
    }

    /** Signed URLs are present once the file is checked and expire after 5 minutes. */
    public record AttachmentView(UUID id, AttachmentPurpose purpose, String status,
            String mimeType, long sizeBytes, Integer durationSec, String sha256,
            URI downloadUrl, URI thumbnailUrl, Instant createdAt) {
    }
}
