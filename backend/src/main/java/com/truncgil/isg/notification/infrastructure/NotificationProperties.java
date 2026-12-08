package com.truncgil.isg.notification.infrastructure;

import java.net.URI;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * Push and e-mail provider settings. A provider without keys is skipped: its deliveries are
 * recorded as SKIPPED and the application keeps working.
 */
@ConfigurationProperties("isg.notification")
record NotificationProperties(@DefaultValue Apns apns, @DefaultValue Fcm fcm,
        @DefaultValue Mail mail) {

    /**
     * Apple Push Notification service with a token based (.p8) key.
     *
     * @param privateKey PEM text or a path to the .p8 file
     * @param production false sends to the sandbox used by development builds
     * @param baseUrl overrides the APNs address, for tests
     */
    record Apns(String teamId, String keyId, String privateKey, String bundleId,
            @DefaultValue("true") boolean production, URI baseUrl) {

        boolean configured() {
            return present(teamId) && present(keyId) && present(privateKey) && present(bundleId);
        }
    }

    /**
     * Firebase Cloud Messaging HTTP v1.
     *
     * @param serviceAccount the service account JSON key, as text or a path to the file
     * @param baseUrl overrides the FCM address, for tests
     */
    record Fcm(String serviceAccount, @DefaultValue("https://fcm.googleapis.com") URI baseUrl) {

        boolean configured() {
            return present(serviceAccount);
        }
    }

    /** @param from sender address of notification e-mails */
    record Mail(@DefaultValue("isg@localhost") String from) {
    }

    private static boolean present(String value) {
        return value != null && !value.isBlank();
    }
}
