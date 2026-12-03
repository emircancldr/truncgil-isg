package com.truncgil.isg.identity.application;

import com.truncgil.isg.identity.domain.RefreshTokenRepository;
import java.time.Clock;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Deletes expired refresh tokens every night. An expired token is rejected anyway, so its row is
 * no longer needed. Safe to run on several instances at once.
 */
@Component
class RefreshTokenCleanup {

    private static final Logger LOG = LoggerFactory.getLogger(RefreshTokenCleanup.class);

    private final RefreshTokenRepository refreshTokens;
    private final Clock clock;

    RefreshTokenCleanup(RefreshTokenRepository refreshTokens, Clock clock) {
        this.refreshTokens = refreshTokens;
        this.clock = clock;
    }

    @Scheduled(cron = "${isg.security.auth.cleanup-cron:0 15 3 * * *}", zone = "UTC")
    @Transactional
    public void deleteExpired() {
        int deleted = refreshTokens.deleteExpiredBefore(clock.instant());
        LOG.info("Deleted {} expired refresh tokens", deleted);
    }
}
