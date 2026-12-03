package com.truncgil.isg.identity.application;

import com.truncgil.isg.shared.domain.UnauthorizedException;

/** Authentication errors with stable codes. Messages never tell which part was wrong. */
final class AuthErrors {

    private AuthErrors() {
    }

    static UnauthorizedException invalidCredentials() {
        return new UnauthorizedException("INVALID_CREDENTIALS",
                "The login or the password is incorrect.");
    }

    static UnauthorizedException accountLocked() {
        return new UnauthorizedException("ACCOUNT_LOCKED",
                "The account is locked because of too many failed logins. Try again later.");
    }

    static UnauthorizedException accountDisabled() {
        return new UnauthorizedException("ACCOUNT_DISABLED", "The account is not active.");
    }

    static UnauthorizedException invalidRefreshToken() {
        return new UnauthorizedException("INVALID_REFRESH_TOKEN",
                "The session has ended. Sign in again.");
    }
}
