package com.truncgil.isg.media.application;

import java.nio.file.Path;
import java.util.OptionalInt;

/** Looks into uploaded files. Implemented with Apache Tika, Commons Imaging and Thumbnailator. */
public interface MediaProcessor {

    /** The real type from the file's content, ignoring what the client claimed. */
    String detectType(Path file);

    /**
     * Removes metadata that may reveal location, device or person (EXIF GPS, XMP, IPTC) without
     * re-encoding the picture. The orientation is kept so the photo is not shown rotated.
     *
     * @return the cleaned image; the same bytes when there was nothing to remove
     */
    byte[] stripMetadata(byte[] image, String mimeType);

    /** Length of an MP4 or QuickTime video in whole seconds, rounded up; empty when unreadable. */
    OptionalInt videoDurationSeconds(Path file);

    /** A JPEG of at most 400 × 400 pixels that keeps the aspect ratio. */
    byte[] thumbnail(byte[] image);
}
