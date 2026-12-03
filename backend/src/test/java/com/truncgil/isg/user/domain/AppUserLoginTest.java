package com.truncgil.isg.user.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class AppUserLoginTest {

    private static final Instant NOW = Instant.parse("2026-12-03T09:00:00Z");
    private static final Duration LOCK = Duration.ofMinutes(15);

    private final AppUser user = new AppUser("10042", "Ayşe Yılmaz", "hash");

    @Test
    void fifthFailedLoginLocksForFifteenMinutes() {
        for (int i = 1; i <= 4; i++) {
            assertThat(user.recordFailedLogin(NOW, 5, LOCK)).isFalse();
        }
        assertThat(user.recordFailedLogin(NOW, 5, LOCK)).isTrue();

        assertThat(user.getLockedUntil()).isEqualTo(NOW.plus(LOCK));
        assertThat(user.getFailedLoginCount()).isZero();
        assertThat(user.isLockedAt(NOW.plus(LOCK).minusSeconds(1))).isTrue();
        assertThat(user.isLockedAt(NOW.plus(LOCK))).isFalse();
    }

    @Test
    void successfulLoginClearsCounterAndLock() {
        user.recordFailedLogin(NOW, 5, LOCK);
        user.recordFailedLogin(NOW, 5, LOCK);

        user.recordSuccessfulLogin(NOW);

        assertThat(user.getFailedLoginCount()).isZero();
        assertThat(user.getLockedUntil()).isNull();
        assertThat(user.getLastLoginAt()).isEqualTo(NOW);
    }

    @Test
    void changingThePasswordDropsTheChangeRequirement() {
        user.requirePasswordChange();

        user.changePasswordHash("new-hash");

        assertThat(user.getPasswordHash()).isEqualTo("new-hash");
        assertThat(user.isMustChangePassword()).isFalse();
    }

    @Test
    void onlyActiveUsersAreActive() {
        assertThat(user.isActive()).isTrue();
        user.deactivate();
        assertThat(user.isActive()).isFalse();
    }
}
