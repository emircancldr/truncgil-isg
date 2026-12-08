package com.truncgil.isg.notification.domain;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

/**
 * Retry rule of push and e-mail deliveries: up to five attempts, waiting 1, 2, 4 and 8 minutes
 * between them.
 */
public final class DeliveryPolicy {

    public static final int MAX_ATTEMPTS = 5;

    private DeliveryPolicy() {
    }

    /**
     * When to try again after a temporary failure.
     *
     * @param attempts attempts made so far, including the failed one
     * @return empty when no attempt is left
     */
    public static Optional<Instant> nextAttempt(int attempts, Instant now) {
        if (attempts >= MAX_ATTEMPTS) {
            return Optional.empty();
        }
        return Optional.of(now.plus(Duration.ofMinutes(1L << (attempts - 1))));
    }
}
