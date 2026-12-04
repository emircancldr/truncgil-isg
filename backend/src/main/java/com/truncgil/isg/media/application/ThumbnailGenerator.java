package com.truncgil.isg.media.application;

import com.truncgil.isg.media.domain.Attachment;
import com.truncgil.isg.media.domain.AttachmentRepository;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.stereotype.Component;

/**
 * Produces photo thumbnails in the background after the upload check commits, so the client
 * does not wait for it. A failed run stays in the event registry and is retried.
 */
@Component
class ThumbnailGenerator {

    private final AttachmentRepository attachments;
    private final ObjectStorage storage;
    private final MediaProcessor processor;

    ThumbnailGenerator(AttachmentRepository attachments, ObjectStorage storage,
            MediaProcessor processor) {
        this.attachments = attachments;
        this.storage = storage;
        this.processor = processor;
    }

    @ApplicationModuleListener
    void on(AttachmentReady event) {
        attachments.findById(event.attachmentId())
                .filter(a -> a.getThumbnailKey() == null)
                .ifPresent(this::generate);
    }

    private void generate(Attachment attachment) {
        Path file = storage.download(attachment.getStorageKey());
        try {
            byte[] thumbnail = processor.thumbnail(Files.readAllBytes(file));
            storage.upload(attachment.thumbnailKeyToUse(), thumbnail, "image/jpeg");
            attachments.updateThumbnailKey(attachment.getId(), attachment.thumbnailKeyToUse());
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
            // A leftover temporary file is removed by the operating system.
        }
    }
}
