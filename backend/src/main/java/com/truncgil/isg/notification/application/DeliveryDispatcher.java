package com.truncgil.isg.notification.application;

import com.truncgil.isg.notification.application.DeliveryStore.DueDelivery;
import com.truncgil.isg.notification.domain.DeliveryPolicy;
import com.truncgil.isg.notification.domain.Platform;
import com.truncgil.isg.notification.domain.PushMessage;
import com.truncgil.isg.notification.domain.SendResult;
import com.truncgil.isg.user.UserDirectory;
import io.micrometer.core.instrument.MeterRegistry;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import net.javacrumbs.shedlock.spring.annotation.SchedulerLock;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Sends queued push and e-mail deliveries every few seconds on one instance at a time.
 * Temporary failures are retried with a growing delay; a push token the provider rejects is
 * removed; a channel without keys or SMTP settings is skipped and the reason recorded.
 */
@Component
public class DeliveryDispatcher {

    private static final Logger LOG = LoggerFactory.getLogger(DeliveryDispatcher.class);
    static final int BATCH = 100;
    static final Duration LEASE = Duration.ofMinutes(2);
    static final int MAX_ERROR = 500;
    /** Delivery attempts by channel and outcome; alert when "failed" grows (section 14.3). */
    static final String METRIC = "isg.notification.deliveries";

    private final DeliveryStore deliveries;
    private final DeviceStore devices;
    private final UserDirectory directory;
    private final Map<Platform, PushSender> push = new EnumMap<>(Platform.class);
    private final EmailSender email;
    private final Clock clock;
    private final MeterRegistry meters;

    DeliveryDispatcher(DeliveryStore deliveries, DeviceStore devices, UserDirectory directory,
            List<PushSender> pushSenders, EmailSender email, Clock clock, MeterRegistry meters) {
        this.deliveries = deliveries;
        this.devices = devices;
        this.directory = directory;
        pushSenders.forEach(sender -> push.put(sender.platform(), sender));
        this.email = email;
        this.clock = clock;
        this.meters = meters;
    }

    @Scheduled(fixedDelayString = "${isg.notification.dispatch-delay:PT5S}")
    @SchedulerLock(name = "notification-delivery", lockAtMostFor = "PT2M")
    public void run() {
        dispatch(clock.instant());
    }

    /** Sends what is due at the given moment; returns how many deliveries were handled. */
    public int dispatch(Instant now) {
        List<DueDelivery> due = deliveries.claimDue(now, now.plus(LEASE), BATCH);
        for (DueDelivery delivery : due) {
            record(delivery, attempt(delivery), now);
        }
        return due.size();
    }

    private SendResult attempt(DueDelivery d) {
        try {
            return "EMAIL".equals(d.channel()) ? sendEmail(d) : sendPush(d);
        } catch (RuntimeException ex) {
            LOG.warn("Delivery {} failed: {}", d.id(), ex.toString());
            return new SendResult.Retry(ex.toString());
        }
    }

    private SendResult sendPush(DueDelivery d) {
        if (d.platform() == null || d.pushToken() == null) {
            return new SendResult.Skipped("The device was removed.");
        }
        PushSender sender = push.get(d.platform());
        if (sender == null || !sender.configured()) {
            return new SendResult.Skipped("Push for " + d.platform() + " is not configured.");
        }
        Map<String, String> data = new HashMap<>();
        data.put("notificationId", d.notificationId().toString());
        data.put("notificationType", d.type().name());
        Optional.ofNullable(d.reportId()).ifPresent(id -> data.put("reportId", id.toString()));
        Optional.ofNullable(d.workOrderId())
                .ifPresent(id -> data.put("workOrderId", id.toString()));
        return sender.send(new PushMessage(d.platform(), d.pushToken(), d.title(), d.body(),
                data));
    }

    private SendResult sendEmail(DueDelivery d) {
        if (!email.configured()) {
            return new SendResult.Skipped("E-mail is not configured.");
        }
        return directory.email(d.recipientId())
                .map(address -> email.send(address, d.title(), d.body()))
                .orElseGet(() -> new SendResult.Skipped("The user has no e-mail address."));
    }

    private void record(DueDelivery d, SendResult result, Instant now) {
        String outcome = switch (result) {
            case SendResult.Sent _ -> "sent";
            case SendResult.Skipped _ -> "skipped";
            case SendResult.Rejected _ -> "rejected";
            case SendResult.Retry _ when d.attemptCount() + 1 >= DeliveryPolicy.MAX_ATTEMPTS ->
                    "failed";
            case SendResult.Retry _ -> "retry";
        };
        meters.counter(METRIC, "channel", d.channel(), "outcome", outcome).increment();
        switch (result) {
            case SendResult.Sent _ -> deliveries.markSent(d.id(), now);
            case SendResult.Skipped skipped -> deliveries.markSkipped(d.id(),
                    truncate(skipped.reason()));
            case SendResult.Rejected rejected -> {
                deliveries.markFailed(d.id(), truncate(rejected.error()));
                if (d.deviceId() != null) {
                    devices.removeById(d.deviceId());
                }
            }
            case SendResult.Retry retry -> DeliveryPolicy.nextAttempt(d.attemptCount() + 1, now)
                    .ifPresentOrElse(
                            next -> deliveries.markRetry(d.id(), truncate(retry.error()), next),
                            () -> deliveries.markFailed(d.id(), truncate(retry.error())));
        }
    }

    private static String truncate(String text) {
        return text == null || text.length() <= MAX_ERROR ? text : text.substring(0, MAX_ERROR);
    }
}
