package com.truncgil.isg.media.infrastructure;

import java.net.URI;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * Object storage connection.
 *
 * @param endpoint address the server uses, for example {@code http://seaweedfs:8333}
 * @param publicEndpoint address put into signed URLs for clients, when it differs from
 *     {@code endpoint} (behind a reverse proxy, for example)
 * @param createBucket create the bucket at startup when missing; for local runs and tests
 */
@ConfigurationProperties("isg.storage")
record StorageProperties(
        URI endpoint,
        URI publicEndpoint,
        @DefaultValue("us-east-1") String region,
        @DefaultValue("isg-media") String bucket,
        String accessKey,
        String secretKey,
        @DefaultValue("false") boolean createBucket) {

    URI signingEndpoint() {
        boolean unset = publicEndpoint == null || publicEndpoint.toString().isBlank();
        return unset ? endpoint : publicEndpoint;
    }
}
