package com.truncgil.isg.notification.infrastructure;

import static org.assertj.core.api.Assertions.assertThat;

import com.nimbusds.jose.crypto.RSASSAVerifier;
import com.nimbusds.jwt.SignedJWT;
import com.truncgil.isg.notification.domain.Platform;
import com.truncgil.isg.notification.domain.PushMessage;
import com.truncgil.isg.notification.domain.SendResult;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.interfaces.RSAPublicKey;
import java.time.Clock;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class FcmPushSenderTest {

    private static final String SEND = "/v1/projects/isg-demo/messages:send";
    private static final PushMessage MESSAGE = new PushMessage(Platform.ANDROID, "fcm:APA91b",
            "Yeni iş emri", "Biriminize P1 öncelikli bir iş emri açıldı.",
            Map.of("notificationType", "WORK_ORDER_CREATED"));

    private final JsonMapper json = JsonMapper.builder().build();
    private FakeProvider google;
    private KeyPair keys;
    private FcmPushSender sender;

    @BeforeEach
    void setUp() throws Exception {
        google = new FakeProvider();
        google.answer("/token", 200, "{\"access_token\":\"ya29.test\",\"expires_in\":3600}");
        KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
        generator.initialize(2048);
        keys = generator.generateKeyPair();
        String serviceAccount = json.writeValueAsString(Map.of(
                "project_id", "isg-demo",
                "client_email", "push@isg-demo.iam.gserviceaccount.com",
                "private_key", FakeProvider.pem(keys.getPrivate()),
                "token_uri", google.url("/token").toString()));
        sender = new FcmPushSender(new NotificationProperties(
                new NotificationProperties.Apns(null, null, null, null, true, null),
                new NotificationProperties.Fcm(serviceAccount, google.url("")),
                new NotificationProperties.Mail("x")), json, Clock.systemUTC());
    }

    @AfterEach
    void tearDown() {
        sender.close();
        google.close();
    }

    @Test
    void exchangesASignedServiceAccountTokenOnceAndSends() throws Exception {
        assertThat(sender.send(MESSAGE)).isInstanceOf(SendResult.Sent.class);
        assertThat(sender.send(MESSAGE)).isInstanceOf(SendResult.Sent.class);

        assertThat(google.received("/token")).hasSize(1);
        String form = URLDecoder.decode(google.received("/token").getFirst().body(),
                StandardCharsets.UTF_8);
        assertThat(form).startsWith("grant_type=" + FcmPushSender.GRANT_TYPE + "&assertion=");
        SignedJWT assertion = SignedJWT.parse(form.substring(form.indexOf("assertion=") + 10));
        assertThat(assertion.verify(new RSASSAVerifier((RSAPublicKey) keys.getPublic())))
                .isTrue();
        assertThat(assertion.getJWTClaimsSet().getStringClaim("scope"))
                .isEqualTo(FcmPushSender.SCOPE);

        FakeProvider.Received send = google.received(SEND).getFirst();
        assertThat(send.headers()).containsEntry("authorization", "Bearer ya29.test");
        assertThat(json.readTree(send.body()).path("message").path("token").asString())
                .isEqualTo("fcm:APA91b");
    }

    @Test
    void unregisteredTokensAreRejectedAndOutagesRetried() {
        google.answer(SEND, 404, "{\"error\":{\"status\":\"NOT_FOUND\",\"details\":"
                + "[{\"errorCode\":\"UNREGISTERED\"}]}}");
        assertThat(sender.send(MESSAGE)).isInstanceOf(SendResult.Rejected.class);

        google.answer(SEND, 503, "{\"error\":{\"status\":\"UNAVAILABLE\"}}");
        assertThat(sender.send(MESSAGE)).isInstanceOf(SendResult.Retry.class);
    }

    @Test
    void anExpiredAccessTokenIsFetchedAgain() {
        google.answer(SEND, 401, "{\"error\":{\"status\":\"UNAUTHENTICATED\"}}");
        assertThat(sender.send(MESSAGE)).isInstanceOf(SendResult.Retry.class);
        google.answer(SEND, 200, "{}");
        assertThat(sender.send(MESSAGE)).isInstanceOf(SendResult.Sent.class);

        assertThat(google.received("/token")).hasSize(2);
    }

    @Test
    void withoutAServiceAccountTheSenderIsNotConfigured() {
        FcmPushSender unconfigured = new FcmPushSender(new NotificationProperties(
                new NotificationProperties.Apns(null, null, null, null, true, null),
                new NotificationProperties.Fcm(" ", google.url("")),
                new NotificationProperties.Mail("x")), json, Clock.systemUTC());

        assertThat(unconfigured.configured()).isFalse();
        unconfigured.close();
    }
}
