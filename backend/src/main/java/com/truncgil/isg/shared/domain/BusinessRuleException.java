package com.truncgil.isg.shared.domain;

/**
 * A business rule rejected the request (answered with 422). The code is stable and machine
 * readable so clients can show a localized message.
 */
public class BusinessRuleException extends RuntimeException {

    private final String code;

    public BusinessRuleException(String code, String message) {
        super(message);
        this.code = code;
    }

    public String getCode() {
        return code;
    }
}
