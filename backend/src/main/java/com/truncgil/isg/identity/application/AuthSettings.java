package com.truncgil.isg.identity.application;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * Session and login rules (implementation plan, sections 13.1 and 13.3).
 *
 * @param bcryptStrength BCrypt cost factor; tests lower it to stay fast
 */
@ConfigurationProperties("isg.security.auth")
public record AuthSettings(
        @DefaultValue("15m") Duration accessTokenTtl,
        @DefaultValue("14d") Duration refreshTokenTtl,
        @DefaultValue("5") int maxFailedAttempts,
        @DefaultValue("15m") Duration lockDuration,
        @DefaultValue("10") int loginRequestsPerMinute,
        @DefaultValue("12") int bcryptStrength) {
}
