package com.truncgil.isg.notification.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class DeliveryPolicyTest {

    private static final Instant NOW = Instant.parse("2026-12-10T08:00:00Z");

    @ParameterizedTest(name = "after attempt {0} wait {1} minutes")
    @CsvSource({"1,1", "2,2", "3,4", "4,8"})
    void waitsLongerAfterEveryFailure(int attempts, long minutes) {
        assertThat(DeliveryPolicy.nextAttempt(attempts, NOW))
                .contains(NOW.plus(Duration.ofMinutes(minutes)));
    }

    @Test
    void givesUpAfterFiveAttempts() {
        assertThat(DeliveryPolicy.nextAttempt(DeliveryPolicy.MAX_ATTEMPTS, NOW)).isEmpty();
    }

    @Test
    void onlyActionableTypesGoOutAsPush() {
        assertThat(NotificationType.WORK_ORDER_ASSIGNED.push()).isTrue();
        assertThat(NotificationType.SLA_THRESHOLD.push()).isTrue();
        assertThat(NotificationType.WORK_ORDER_RESOLVED.push()).isFalse();
        assertThat(NotificationType.WORK_ORDER_RETURNED.push()).isFalse();
        assertThat(NotificationType.COMMENT_ADDED.push()).isFalse();
    }
}
