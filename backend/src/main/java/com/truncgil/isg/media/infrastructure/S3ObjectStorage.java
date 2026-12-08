package com.truncgil.isg.media.infrastructure;

import com.truncgil.isg.media.application.ObjectStorage;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.nio.file.attribute.FileAttribute;
import java.nio.file.attribute.PosixFilePermission;
import java.nio.file.attribute.PosixFilePermissions;
import java.time.Duration;
import java.util.Optional;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.InitializingBean;
import org.springframework.stereotype.Component;
import software.amazon.awssdk.core.ResponseInputStream;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.GetObjectResponse;
import software.amazon.awssdk.services.s3.model.NoSuchBucketException;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.S3Exception;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;

/** {@link ObjectStorage} on an S3 compatible store with one private bucket. */
@Component
class S3ObjectStorage implements ObjectStorage, InitializingBean {

    private static final Logger LOG = LoggerFactory.getLogger(S3ObjectStorage.class);
    private static final int NOT_FOUND = 404;
    /** Downloads may hold personal photos: only the application user can read them. */
    private static final FileAttribute<Set<PosixFilePermission>> OWNER_ONLY =
            PosixFilePermissions.asFileAttribute(PosixFilePermissions.fromString("rw-------"));

    private final S3Client s3;
    private final S3Presigner presigner;
    private final StorageProperties properties;

    S3ObjectStorage(S3Client s3, S3Presigner presigner, StorageProperties properties) {
        this.s3 = s3;
        this.presigner = presigner;
        this.properties = properties;
    }

    @Override
    public void afterPropertiesSet() {
        if (!properties.createBucket()) {
            return;
        }
        try {
            s3.headBucket(b -> b.bucket(properties.bucket()));
        } catch (NoSuchBucketException ex) {
            createBucket();
        } catch (S3Exception ex) {
            if (ex.statusCode() != NOT_FOUND) {
                throw ex;
            }
            createBucket();
        }
    }

    @Override
    public URI presignUpload(String key, String contentType, long sizeBytes, Duration validFor) {
        return URI.create(presigner.presignPutObject(p -> p
                .signatureDuration(validFor)
                .putObjectRequest(o -> o.bucket(properties.bucket()).key(key)
                        .contentType(contentType).contentLength(sizeBytes)))
                .url().toString());
    }

    @Override
    public URI presignDownload(String key, Duration validFor) {
        return URI.create(presigner.presignGetObject(p -> p
                .signatureDuration(validFor)
                .getObjectRequest(o -> o.bucket(properties.bucket()).key(key)))
                .url().toString());
    }

    @Override
    public Optional<Long> size(String key) {
        try {
            return Optional.of(s3.headObject(o -> o.bucket(properties.bucket()).key(key))
                    .contentLength());
        } catch (NoSuchKeyException ex) {
            return Optional.empty();
        } catch (S3Exception ex) {
            if (ex.statusCode() == NOT_FOUND) {
                return Optional.empty();
            }
            throw ex;
        }
    }

    /** The temporary file is removed again when the download breaks off half way. */
    @Override
    public Path download(String key) {
        try (ResponseInputStream<GetObjectResponse> in =
                s3.getObject(o -> o.bucket(properties.bucket()).key(key))) {
            Path file = Files.createTempFile("isg-upload-", ".tmp", OWNER_ONLY);
            try {
                Files.copy(in, file, StandardCopyOption.REPLACE_EXISTING);
            } catch (IOException | RuntimeException ex) {
                Files.deleteIfExists(file);
                throw ex;
            }
            return file;
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }

    @Override
    public void upload(String key, byte[] content, String contentType) {
        s3.putObject(o -> o.bucket(properties.bucket()).key(key).contentType(contentType),
                RequestBody.fromBytes(content));
    }

    @Override
    public void delete(String key) {
        s3.deleteObject(o -> o.bucket(properties.bucket()).key(key));
    }

    private void createBucket() {
        s3.createBucket(b -> b.bucket(properties.bucket()));
        LOG.info("Created object storage bucket {}", properties.bucket());
    }
}
