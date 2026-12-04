package com.truncgil.isg.media.application;

import java.net.URI;
import java.nio.file.Path;
import java.time.Duration;
import java.util.Optional;

/** The private object store (SeaweedFS through its S3 interface). */
public interface ObjectStorage {

    /**
     * A signed address the client uploads one file to with HTTP PUT. Content type and length are
     * part of the signature, so the client cannot upload anything else.
     */
    URI presignUpload(String key, String contentType, long sizeBytes, Duration validFor);

    URI presignDownload(String key, Duration validFor);

    /** Size of the stored object, or empty when nothing was uploaded under the key. */
    Optional<Long> size(String key);

    /** Copies the object into a temporary file; the caller deletes the file. */
    Path download(String key);

    void upload(String key, byte[] content, String contentType);

    /** Deletes the object; a missing object is not an error. */
    void delete(String key);
}
