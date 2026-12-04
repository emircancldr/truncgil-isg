package com.truncgil.isg.media.domain;

import com.truncgil.isg.media.MediaKind;
import java.util.Map;
import java.util.Optional;

/**
 * Accepted file types and limits (implementation plan, section 9.5). Photos are resized to
 * 2048 pixels on the device, so 10 MB is generous; videos are at most 30 seconds and 50 MB.
 * HEIC and WebP are not accepted; the apps send JPEG.
 */
public final class MediaRules {

    public static final long MAX_PHOTO_BYTES = 10L * 1024 * 1024;
    public static final long MAX_VIDEO_BYTES = 50L * 1024 * 1024;
    public static final int MAX_VIDEO_SECONDS = 30;
    public static final int MAX_PHOTOS_PER_REPORT = 5;
    public static final int MAX_VIDEOS_PER_REPORT = 1;
    /** Uploads a user may keep waiting for a report at the same time. */
    public static final int MAX_UNLINKED_PER_USER = 20;

    private static final Map<String, MediaKind> TYPES = Map.of(
            "image/jpeg", MediaKind.PHOTO,
            "image/png", MediaKind.PHOTO,
            "video/mp4", MediaKind.VIDEO,
            "video/quicktime", MediaKind.VIDEO);

    private MediaRules() {
    }

    public static Optional<MediaKind> kindOf(String mimeType) {
        return Optional.ofNullable(mimeType == null ? null : TYPES.get(mimeType));
    }

    public static long maxBytes(MediaKind kind) {
        return kind == MediaKind.PHOTO ? MAX_PHOTO_BYTES : MAX_VIDEO_BYTES;
    }
}
