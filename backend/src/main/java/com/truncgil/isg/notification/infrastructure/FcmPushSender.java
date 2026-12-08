package com.truncgil.isg.notification.infrastructure;

import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import com.truncgil.isg.notification.application.PushSender;
import com.truncgil.isg.notification.domain.Platform;
import com.truncgil.isg.notification.domain.PushMessage;
import com.truncgil.isg.notification.domain.SendResult;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Android push over the FCM HTTP v1 API. The service account signs a JWT (RS256) that Google
 * exchanges for an access token (RFC 7523), which is reused until shortly before it expires.
 * Without a service account every delivery is skipped.
 */
@Component
class FcmPushSender implements PushSender, AutoCloseable {

    private static final Logger LOG = LoggerFactory.getLogger(FcmPushSender.class);
    static final String SCOPE = "https://www.googleapis.com/auth/firebase.messaging";
    static final String GRANT_TYPE = "urn:ietf:params:oauth:grant-type:jwt-bearer";

    /** The parts of a service account key that are needed. */
    record ServiceAccount(String projectId, String clientEmail, String privateKey,
            URI tokenUri) {
    }

    private final ServiceAccount account;
    private final URI baseUrl;
    private final JsonMapper json;
    private final Clock clock;
    private final HttpClient http = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10)).build();
    private String accessToken;
    private Instant accessTokenExpiresAt = Instant.EPOCH;

    FcmPushSender(NotificationProperties properties, JsonMapper json, Clock clock) {
        this.json = json;
        this.clock = clock;
        this.baseUrl = properties.fcm().baseUrl();
        if (properties.fcm().configured()) {
            this.account = parse(properties.fcm().serviceAccount());
        } else {
            LOG.info("FCM service account is not set; Android push deliveries will be skipped.");
            this.account = null;
        }
    }

    @Override
    public Platform platform() {
        return Platform.ANDROID;
    }

    @Override
    public boolean configured() {
        return account != null;
    }

    @Override
    public SendResult send(PushMessage message) {
        Map<String, Object> body = Map.of("message", Map.of(
                "token", message.token(),
                "notification", Map.of("title", message.title(), "body", message.body()),
                "data", message.data(),
                "android", Map.of("priority", "HIGH")));
        try {
            HttpResponse<String> response = http.send(HttpRequest.newBuilder(baseUrl.resolve(
                                    "/v1/projects/" + account.projectId() + "/messages:send"))
                            .timeout(Duration.ofSeconds(10))
                            .header("Authorization", "Bearer " + accessToken())
                            .header("Content-Type", "application/json")
                            .POST(HttpRequest.BodyPublishers.ofString(
                                    json.writeValueAsString(body)))
                            .build(),
                    HttpResponse.BodyHandlers.ofString());
            return result(response.statusCode(), response.body());
        } catch (IOException ex) {
            return new SendResult.Retry("FCM request failed: " + ex.getMessage());
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            return new SendResult.Retry("Interrupted");
        }
    }

    private SendResult result(int status, String body) {
        if (status == 200) {
            return new SendResult.Sent();
        }
        String text = body == null ? "" : body;
        if (status == 404 || text.contains("UNREGISTERED")) {
            return new SendResult.Rejected("FCM " + status + " UNREGISTERED");
        }
        if (status == 401) {
            resetToken();
        }
        return new SendResult.Retry("FCM " + status + " " + text);
    }

    private synchronized String accessToken() throws IOException, InterruptedException {
        Instant now = clock.instant();
        if (accessToken != null && now.isBefore(accessTokenExpiresAt)) {
            return accessToken;
        }
        String form = "grant_type=" + URLEncoder.encode(GRANT_TYPE, StandardCharsets.UTF_8)
                + "&assertion=" + assertion(now);
        HttpResponse<String> response = http.send(HttpRequest.newBuilder(account.tokenUri())
                        .timeout(Duration.ofSeconds(10))
                        .header("Content-Type", "application/x-www-form-urlencoded")
                        .POST(HttpRequest.BodyPublishers.ofString(form))
                        .build(),
                HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() != 200) {
            throw new IOException("Google token endpoint answered " + response.statusCode());
        }
        JsonNode token = json.readTree(response.body());
        accessToken = token.path("access_token").asString();
        // Renew a minute early so a token never expires in the middle of a request.
        accessTokenExpiresAt = now.plusSeconds(token.path("expires_in").asLong(3600) - 60);
        return accessToken;
    }

    private String assertion(Instant now) {
        try {
            SignedJWT jwt = new SignedJWT(new JWSHeader(JWSAlgorithm.RS256),
                    new JWTClaimsSet.Builder()
                            .issuer(account.clientEmail())
                            .audience(account.tokenUri().toString())
                            .claim("scope", SCOPE)
                            .issueTime(Date.from(now))
                            .expirationTime(Date.from(now.plus(Duration.ofHours(1))))
                            .build());
            jwt.sign(new RSASSASigner(PemKeys.privateKey(account.privateKey())));
            return jwt.serialize();
        } catch (JOSEException ex) {
            throw new IllegalStateException("Cannot sign the FCM token request", ex);
        }
    }

    private synchronized void resetToken() {
        accessToken = null;
    }

    private ServiceAccount parse(String value) {
        String text = value.strip();
        try {
            if (!text.startsWith("{")) {
                text = Files.readString(Path.of(text));
            }
        } catch (IOException ex) {
            throw new UncheckedIOException("Cannot read the FCM service account file", ex);
        }
        JsonNode node = json.readTree(text);
        return new ServiceAccount(node.path("project_id").asString(),
                node.path("client_email").asString(), node.path("private_key").asString(),
                URI.create(node.path("token_uri").asString("https://oauth2.googleapis.com/token")));
    }

    @Override
    public void close() {
        http.close();
    }
}
