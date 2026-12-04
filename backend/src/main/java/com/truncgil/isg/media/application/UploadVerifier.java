package com.truncgil.isg.media.application;

import com.truncgil.isg.media.MediaKind;
import com.truncgil.isg.media.domain.Attachment;
import com.truncgil.isg.media.domain.MediaRules;
import com.truncgil.isg.shared.domain.BusinessRuleException;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.DigestInputStream;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.OptionalInt;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;

/**
 * Checks an uploaded file: it must exist with the announced size, its content must really be an
 * accepted type of the announced kind, and videos must be at most 30 seconds. Photos lose their
 * location metadata before the SHA-256 hash is taken. A rejected file is deleted at once.
 */
@Component
class UploadVerifier {

    private final ObjectStorage storage;
    private final MediaProcessor processor;
    private final ApplicationEventPublisher events;

    UploadVerifier(ObjectStorage storage, MediaProcessor processor,
            ApplicationEventPublisher events) {
        this.storage = storage;
        this.processor = processor;
        this.events = events;
    }

    void verify(Attachment attachment) {
        String key = attachment.getStorageKey();
        long size = storage.size(key).orElseThrow(() -> new BusinessRuleException(
                "UPLOAD_MISSING", "The file has not been uploaded yet."));
        if (size != attachment.getSizeBytes()) {
            throw reject(key, "SIZE_MISMATCH", "The uploaded file has a different size.");
        }
        Path file = storage.download(key);
        try {
            String detected = processor.detectType(file);
            MediaKind kind = MediaRules.kindOf(detected).orElseThrow(() -> reject(key,
                    "UNSUPPORTED_MEDIA_TYPE", "The file is not a JPEG, PNG, MP4 or MOV file."));
            if (kind != attachment.kind()) {
                throw reject(key, "UNSUPPORTED_MEDIA_TYPE",
                        "The file content does not match the announced type.");
            }
            if (kind == MediaKind.PHOTO) {
                verifyPhoto(attachment, file, detected);
            } else {
                verifyVideo(attachment, file, detected);
            }
        } finally {
            deleteQuietly(file);
        }
    }

    private void verifyPhoto(Attachment attachment, Path file, String mimeType) {
        byte[] original = read(file);
        byte[] cleaned = processor.stripMetadata(original, mimeType);
        if (cleaned != original) {
            storage.upload(attachment.getStorageKey(), cleaned, mimeType);
        }
        attachment.markReady(mimeType, cleaned.length, sha256(cleaned), null);
        events.publishEvent(new AttachmentReady(attachment.getId()));
    }

    private void verifyVideo(Attachment attachment, Path file, String mimeType) {
        OptionalInt seconds = processor.videoDurationSeconds(file);
        if (seconds.isEmpty()) {
            throw reject(attachment.getStorageKey(), "VIDEO_UNREADABLE",
                    "The length of the video could not be read.");
        }
        if (seconds.getAsInt() > MediaRules.MAX_VIDEO_SECONDS) {
            throw reject(attachment.getStorageKey(), "VIDEO_TOO_LONG",
                    "Videos may be at most " + MediaRules.MAX_VIDEO_SECONDS + " seconds.");
        }
        attachment.markReady(mimeType, attachment.getSizeBytes(), sha256(file),
                seconds.getAsInt());
    }

    private BusinessRuleException reject(String key, String code, String message) {
        storage.delete(key);
        return new BusinessRuleException(code, message);
    }

    private static String sha256(byte[] content) {
        return HexFormat.of().formatHex(digest().digest(content));
    }

    private static String sha256(Path file) {
        MessageDigest digest = digest();
        try (InputStream in = new DigestInputStream(Files.newInputStream(file), digest)) {
            in.transferTo(java.io.OutputStream.nullOutputStream());
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
        return HexFormat.of().formatHex(digest.digest());
    }

    private static MessageDigest digest() {
        try {
            return MessageDigest.getInstance("SHA-256");
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }

    private static byte[] read(Path file) {
        try {
            return Files.readAllBytes(file);
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }

    private static void deleteQuietly(Path file) {
        try {
            Files.deleteIfExists(file);
        } catch (IOException ignored) {
            // A leftover temporary file is removed by the operating system.
        }
    }
}
