package com.truncgil.isg.notification.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.entry;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.truncgil.isg.notification.application.DeliveryStore.DueDelivery;
import com.truncgil.isg.notification.domain.NotificationType;
import com.truncgil.isg.notification.domain.Platform;
import com.truncgil.isg.notification.domain.PushMessage;
import com.truncgil.isg.notification.domain.SendResult;
import com.truncgil.isg.user.UserDirectory;
import io.micrometer.core.instrument.simple.SimpleMeterRegistry;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

class DeliveryDispatcherTest {

    private static final Instant NOW = Instant.parse("2026-12-10T08:00:00Z");

    private final DeliveryStore deliveries = mock(DeliveryStore.class);
    private final DeviceStore devices = mock(DeviceStore.class);
    private final UserDirectory directory = mock(UserDirectory.class);
    private final PushSender ios = mock(PushSender.class);
    private final EmailSender email = mock(EmailSender.class);
    private final SimpleMeterRegistry meters = new SimpleMeterRegistry();
    private DeliveryDispatcher dispatcher;

    @BeforeEach
    void setUp() {
        when(ios.platform()).thenReturn(Platform.IOS);
        when(ios.configured()).thenReturn(true);
        dispatcher = new DeliveryDispatcher(deliveries, devices, directory, List.of(ios), email,
                Clock.fixed(NOW, ZoneOffset.UTC), meters);
    }

    @Test
    void sentPushIsMarkedSent() {
        DueDelivery d = due(push(Platform.IOS, 0));
        when(ios.send(any())).thenReturn(new SendResult.Sent());

        dispatcher.dispatch(NOW);

        verify(deliveries).claimDue(NOW, NOW.plus(DeliveryDispatcher.LEASE),
                DeliveryDispatcher.BATCH);
        verify(deliveries).markSent(d.id(), NOW);
        assertThat(outcomes("PUSH", "sent")).isEqualTo(1);
    }

    @Test
    void aPushTellsTheAppWhichRecordToOpenAndWhatToMarkRead() {
        DueDelivery d = due(push(Platform.IOS, 0));
        when(ios.send(any())).thenReturn(new SendResult.Sent());

        dispatcher.dispatch(NOW);

        ArgumentCaptor<PushMessage> sent = ArgumentCaptor.forClass(PushMessage.class);
        verify(ios).send(sent.capture());
        assertThat(sent.getValue().data()).containsOnly(
                entry("notificationId", d.notificationId().toString()),
                entry("notificationType", "WORK_ORDER_ASSIGNED"),
                entry("workOrderId", d.workOrderId().toString()));
    }

    @Test
    void aRejectedTokenFailsTheDeliveryAndForgetsTheDevice() {
        DueDelivery d = due(push(Platform.IOS, 0));
        when(ios.send(any())).thenReturn(new SendResult.Rejected("APNs 410 Unregistered"));

        dispatcher.dispatch(NOW);

        verify(deliveries).markFailed(d.id(), "APNs 410 Unregistered");
        verify(devices).removeById(d.deviceId());
    }

    @Test
    void temporaryFailuresAreRetriedUntilTheLastAttempt() {
        DueDelivery first = due(push(Platform.IOS, 0));
        when(ios.send(any())).thenThrow(new IllegalStateException("boom"));
        dispatcher.dispatch(NOW);
        verify(deliveries).markRetry(eq(first.id()), contains("boom"),
                eq(NOW.plus(Duration.ofMinutes(1))));

        DueDelivery last = due(push(Platform.IOS, 4));
        doReturn(new SendResult.Retry("APNs 503")).when(ios).send(any());
        dispatcher.dispatch(NOW);
        verify(deliveries).markFailed(last.id(), "APNs 503");
        verify(devices, never()).removeById(any());
        assertThat(outcomes("PUSH", "retry")).isEqualTo(1);
        assertThat(outcomes("PUSH", "failed")).isEqualTo(1);
    }

    @Test
    void platformsWithoutASenderAreSkipped() {
        DueDelivery d = due(push(Platform.ANDROID, 0));

        dispatcher.dispatch(NOW);

        verify(deliveries).markSkipped(d.id(), "Push for ANDROID is not configured.");
    }

    @Test
    void emailGoesToTheRecipientsAddressWhenConfigured() {
        DueDelivery d = due(email(0));
        when(email.configured()).thenReturn(true);
        when(directory.email(d.recipientId())).thenReturn(Optional.of("ali@example.com"));
        when(email.send("ali@example.com", d.title(), d.body())).thenReturn(new SendResult.Sent());

        dispatcher.dispatch(NOW);

        verify(deliveries).markSent(d.id(), NOW);
    }

    @Test
    void emailWithoutSmtpOrAddressIsSkipped() {
        DueDelivery d = due(email(0));
        dispatcher.dispatch(NOW);
        verify(deliveries).markSkipped(d.id(), "E-mail is not configured.");

        DueDelivery other = due(email(0));
        when(email.configured()).thenReturn(true);
        when(directory.email(any())).thenReturn(Optional.empty());
        dispatcher.dispatch(NOW);
        verify(deliveries).markSkipped(other.id(), "The user has no e-mail address.");
    }

    private double outcomes(String channel, String outcome) {
        return meters.counter(DeliveryDispatcher.METRIC, "channel", channel, "outcome", outcome)
                .count();
    }

    private DueDelivery due(DueDelivery d) {
        when(deliveries.claimDue(any(), any(), anyInt())).thenReturn(List.of(d));
        return d;
    }

    private static DueDelivery push(Platform platform, int attempts) {
        return new DueDelivery(UUID.randomUUID(), "PUSH", UUID.randomUUID(), platform, "token",
                attempts, UUID.randomUUID(), NotificationType.WORK_ORDER_ASSIGNED, "Başlık",
                "Metin", null, UUID.randomUUID(), UUID.randomUUID());
    }

    private static DueDelivery email(int attempts) {
        return new DueDelivery(UUID.randomUUID(), "EMAIL", null, null, null, attempts,
                UUID.randomUUID(), NotificationType.REPORT_REJECTED, "Başlık", "Metin",
                UUID.randomUUID(), null, UUID.randomUUID());
    }
}
