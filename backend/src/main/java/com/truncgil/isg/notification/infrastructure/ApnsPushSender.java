package com.truncgil.isg.notification.infrastructure;

import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.ECDSASigner;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import com.truncgil.isg.notification.application.PushSender;
import com.truncgil.isg.notification.domain.Platform;
import com.truncgil.isg.notification.domain.PushMessage;
import com.truncgil.isg.notification.domain.SendResult;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.security.interfaces.ECPrivateKey;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

/**
 * iOS push over the APNs HTTP/2 API with a provider token: an ES256 JWT signed with the team's
 * .p8 key, reused for 40 minutes as Apple asks. Without keys every delivery is skipped.
 */
@Component
class ApnsPushSender implements PushSender, AutoCloseable {

    private static final Logger LOG = LoggerFactory.getLogger(ApnsPushSender.class);
    static final URI PRODUCTION = URI.create("https://api.push.apple.com");
    static final URI SANDBOX = URI.create("https://api.sandbox.push.apple.com");
    static final Duration TOKEN_LIFETIME = Duration.ofMinutes(40);
    private static final Set<String> BAD_TOKEN =
            Set.of("BadDeviceToken", "DeviceTokenNotForTopic", "Unregistered");

    private final NotificationProperties.Apns config;
    private final ECPrivateKey key;
    private final URI baseUrl;
    private final JsonMapper json;
    private final Clock clock;
    private final HttpClient http = HttpClient.newBuilder()
            .version(HttpClient.Version.HTTP_2).connectTimeout(Duration.ofSeconds(10)).build();
    private String token;
    private Instant tokenIssuedAt = Instant.EPOCH;

    ApnsPushSender(NotificationProperties properties, JsonMapper json, Clock clock) {
        this.config = properties.apns();
        this.json = json;
        this.clock = clock;
        if (config.configured()) {
            this.key = (ECPrivateKey) PemKeys.privateKey(config.privateKey());
            this.baseUrl = config.baseUrl() != null ? config.baseUrl() : defaultUrl(config);
        } else {
            LOG.info("APNs keys are not set; iOS push deliveries will be skipped.");
            this.key = null;
            this.baseUrl = null;
        }
    }

    private static URI defaultUrl(NotificationProperties.Apns config) {
        return config.production() ? PRODUCTION : SANDBOX;
    }

    @Override
    public Platform platform() {
        return Platform.IOS;
    }

    @Override
    public boolean configured() {
        return key != null;
    }

    @Override
    public SendResult send(PushMessage message) {
        Map<String, Object> payload = new LinkedHashMap<>();
        // expo-notifications hands the app the "body" object of a remote notification as its data.
        payload.put("body", message.data());
        payload.put("aps", Map.of("alert", Map.of("title", message.title(),
                "body", message.body()), "sound", "default"));
        HttpRequest request = HttpRequest.newBuilder(
                        baseUrl.resolve("/3/device/" + message.token()))
                .timeout(Duration.ofSeconds(10))
                .header("authorization", "bearer " + providerToken())
                .header("apns-topic", config.bundleId())
                .header("apns-push-type", "alert")
                .header("apns-priority", "10")
                .header("content-type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(payload)))
                .build();
        try {
            HttpResponse<String> response = http.send(request,
                    HttpResponse.BodyHandlers.ofString());
            return result(response.statusCode(), reason(response.body()));
        } catch (IOException ex) {
            return new SendResult.Retry("APNs request failed: " + ex.getMessage());
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            return new SendResult.Retry("Interrupted");
        }
    }

    private SendResult result(int status, String reason) {
        if (status == 200) {
            return new SendResult.Sent();
        }
        if (status == 410 || BAD_TOKEN.contains(reason)) {
            return new SendResult.Rejected("APNs " + status + " " + reason);
        }
        if ("ExpiredProviderToken".equals(reason)) {
            resetToken();
        }
        return new SendResult.Retry("APNs " + status + " " + reason);
    }

    private String reason(String body) {
        if (body == null || body.isBlank()) {
            return "";
        }
        return json.readTree(body).path("reason").asString("");
    }

    private synchronized String providerToken() {
        Instant now = clock.instant();
        if (token == null || tokenIssuedAt.plus(TOKEN_LIFETIME).isBefore(now)) {
            try {
                SignedJWT jwt = new SignedJWT(
                        new JWSHeader.Builder(JWSAlgorithm.ES256).keyID(config.keyId()).build(),
                        new JWTClaimsSet.Builder().issuer(config.teamId())
                                .issueTime(Date.from(now)).build());
                jwt.sign(new ECDSASigner(key));
                token = jwt.serialize();
                tokenIssuedAt = now;
            } catch (JOSEException ex) {
                throw new IllegalStateException("Cannot sign the APNs provider token", ex);
            }
        }
        return token;
    }

    private synchronized void resetToken() {
        token = null;
    }

    @Override
    public void close() {
        http.close();
    }
}
