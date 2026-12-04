package com.truncgil.isg.media;

import java.net.URI;
import java.time.Instant;
import java.util.UUID;

/**
 * An attachment as other modules see it. The URLs are signed and expire after 5 minutes; they
 * are null when not requested.
 *
 * @param sha256 hash of the stored file, proves the file was not changed later
 */
public record AttachmentInfo(UUID id, MediaKind kind, String mimeType, long sizeBytes,
        Integer durationSec, String sha256, URI url, URI thumbnailUrl, Instant createdAt) {
}
