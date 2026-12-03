package com.truncgil.isg.identity.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class RefreshTokenTest {

    private static final Instant NOW = Instant.parse("2026-12-03T09:00:00Z");

    private final RefreshToken token = RefreshToken.issue(UUID.randomUUID(), UUID.randomUUID(),
            "0".repeat(64), NOW, Duration.ofDays(14));

    @Test
    void expiresAfterItsLifetime() {
        assertThat(token.isExpiredAt(NOW.plus(Duration.ofDays(14)).minusSeconds(1))).isFalse();
        assertThat(token.isExpiredAt(NOW.plus(Duration.ofDays(14)))).isTrue();
    }

    @Test
    void replacingRevokesAndPointsToTheNextToken() {
        UUID next = UUID.randomUUID();

        token.replaceWith(next, NOW);

        assertThat(token.isRevoked()).isTrue();
        assertThat(token.getRevokedAt()).isEqualTo(NOW);
        assertThat(token.getReplacedBy()).isEqualTo(next);
    }

    @Test
    void revokingTwiceKeepsTheFirstTime() {
        token.revoke(NOW);
        token.revoke(NOW.plusSeconds(60));

        assertThat(token.getRevokedAt()).isEqualTo(NOW);
    }
}
