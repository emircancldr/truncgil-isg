package com.truncgil.isg.shared.domain;

/**
 * The caller could not be authenticated (answered with 401). The code tells clients why, for
 * example {@code INVALID_CREDENTIALS} or {@code ACCOUNT_LOCKED}.
 */
public class UnauthorizedException extends RuntimeException {

    private final String code;

    public UnauthorizedException(String code, String message) {
        super(message);
        this.code = code;
    }

    public String getCode() {
        return code;
    }
}
