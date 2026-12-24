package com.truncgil.isg.notification.infrastructure;

import static org.assertj.core.api.Assertions.assertThat;

import com.nimbusds.jose.crypto.ECDSAVerifier;
import com.nimbusds.jwt.SignedJWT;
import com.truncgil.isg.notification.domain.Platform;
import com.truncgil.isg.notification.domain.PushMessage;
import com.truncgil.isg.notification.domain.SendResult;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.interfaces.ECPublicKey;
import java.security.spec.ECGenParameterSpec;
import java.time.Clock;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class ApnsPushSenderTest {

    private static final PushMessage MESSAGE = new PushMessage(Platform.IOS, "a1b2c3",
            "WO-2026-000001 size atandı", "Size yeni bir iş atandı.",
            Map.of("workOrderId", "0193f0aa-0000-7000-8000-000000000001"));

    private final JsonMapper json = JsonMapper.builder().build();
    private FakeProvider apple;
    private KeyPair keys;
    private ApnsPushSender sender;

    @BeforeEach
    void setUp() throws Exception {
        apple = new FakeProvider();
        KeyPairGenerator generator = KeyPairGenerator.getInstance("EC");
        generator.initialize(new ECGenParameterSpec("secp256r1"));
        keys = generator.generateKeyPair();
        sender = new ApnsPushSender(properties(new NotificationProperties.Apns("TEAM123456",
                "KEY1234567", FakeProvider.pem(keys.getPrivate()), "com.truncgil.isg", false,
                apple.url(""))), json, Clock.systemUTC());
    }

    @AfterEach
    void tearDown() {
        sender.close();
        apple.close();
    }

    @Test
    void sendsAnAlertSignedWithTheTeamKey() throws Exception {
        assertThat(sender.send(MESSAGE)).isInstanceOf(SendResult.Sent.class);

        FakeProvider.Received request = apple.received("/3/device/a1b2c3").getFirst();
        assertThat(request.headers()).containsEntry("apns-topic", "com.truncgil.isg")
                .containsEntry("apns-push-type", "alert");
        SignedJWT token = SignedJWT.parse(request.headers().get("authorization")
                .substring("bearer ".length()));
        assertThat(token.verify(new ECDSAVerifier((ECPublicKey) keys.getPublic()))).isTrue();
        assertThat(token.getHeader().getKeyID()).isEqualTo("KEY1234567");
        assertThat(token.getJWTClaimsSet().getIssuer()).isEqualTo("TEAM123456");
        assertThat(json.readTree(request.body()).path("aps").path("alert").path("title")
                .asString()).isEqualTo("WO-2026-000001 size atandı");
        assertThat(json.readTree(request.body()).path("body").path("workOrderId").asString())
                .isEqualTo("0193f0aa-0000-7000-8000-000000000001");
    }

    @Test
    void reusesTheProviderToken() {
        sender.send(MESSAGE);
        sender.send(MESSAGE);

        assertThat(apple.received("/3/device/")).extracting(r -> r.headers().get("authorization"))
                .containsOnly(apple.received("/3/device/").getFirst().headers()
                        .get("authorization"));
    }

    @Test
    void deadTokensAreRejectedAndOutagesRetried() {
        apple.answer("/3/device/", 410, "{\"reason\":\"Unregistered\"}");
        assertThat(sender.send(MESSAGE)).isInstanceOf(SendResult.Rejected.class);

        apple.answer("/3/device/", 400, "{\"reason\":\"BadDeviceToken\"}");
        assertThat(sender.send(MESSAGE)).isInstanceOf(SendResult.Rejected.class);

        apple.answer("/3/device/", 503, "{\"reason\":\"ServiceUnavailable\"}");
        assertThat(sender.send(MESSAGE)).isInstanceOf(SendResult.Retry.class);
    }

    @Test
    void withoutKeysTheSenderIsNotConfigured() {
        ApnsPushSender unconfigured = new ApnsPushSender(properties(
                new NotificationProperties.Apns(null, null, null, null, true, null)), json,
                Clock.systemUTC());

        assertThat(unconfigured.configured()).isFalse();
        unconfigured.close();
    }

    private static NotificationProperties properties(NotificationProperties.Apns apns) {
        return new NotificationProperties(apns,
                new NotificationProperties.Fcm(null, null), new NotificationProperties.Mail("x"));
    }
}
