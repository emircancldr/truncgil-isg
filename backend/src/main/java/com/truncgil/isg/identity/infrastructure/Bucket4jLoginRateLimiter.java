package com.truncgil.isg.identity.infrastructure;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.truncgil.isg.identity.application.AuthSettings;
import com.truncgil.isg.identity.application.LoginRateLimiter;
import com.truncgil.isg.shared.domain.TooManyRequestsException;
import io.github.bucket4j.Bucket;
import io.github.bucket4j.ConsumptionProbe;
import java.time.Duration;
import java.util.concurrent.TimeUnit;
import org.springframework.stereotype.Component;

/**
 * In-memory token bucket per client address. Idle buckets are evicted, so the map cannot grow
 * without bound. Each instance counts on its own; a shared store is needed once several
 * instances run behind a load balancer.
 */
@Component
class Bucket4jLoginRateLimiter implements LoginRateLimiter {

    private static final Duration WINDOW = Duration.ofMinutes(1);

    private final Cache<String, Bucket> buckets = Caffeine.newBuilder()
            .expireAfterAccess(Duration.ofMinutes(5))
            .maximumSize(100_000)
            .build();
    private final int requestsPerMinute;

    Bucket4jLoginRateLimiter(AuthSettings settings) {
        this.requestsPerMinute = settings.loginRequestsPerMinute();
    }

    @Override
    public void acquire(String clientAddress) {
        Bucket bucket = buckets.get(clientAddress, key -> newBucket());
        ConsumptionProbe probe = bucket.tryConsumeAndReturnRemaining(1);
        if (!probe.isConsumed()) {
            long seconds = TimeUnit.NANOSECONDS.toSeconds(probe.getNanosToWaitForRefill()) + 1;
            throw new TooManyRequestsException(seconds);
        }
    }

    private Bucket newBucket() {
        return Bucket.builder()
                .addLimit(limit -> limit.capacity(requestsPerMinute)
                        .refillIntervally(requestsPerMinute, WINDOW))
                .build();
    }
}
