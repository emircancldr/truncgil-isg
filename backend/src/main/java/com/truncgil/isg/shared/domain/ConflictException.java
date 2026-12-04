package com.truncgil.isg.shared.domain;

/**
 * The request clashes with existing data, for example a code that is already used (answered
 * with 409).
 */
public class ConflictException extends RuntimeException {

    private final String code;

    public ConflictException(String code, String message) {
        super(message);
        this.code = code;
    }

    public String getCode() {
        return code;
    }
}
