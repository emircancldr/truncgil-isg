package com.truncgil.isg.shared.domain;

/**
 * The caller may see the record but is not allowed to do this with it (answered with 403).
 * Records outside the caller's scope answer {@link NotFoundException} instead.
 */
public class ForbiddenException extends RuntimeException {

    public ForbiddenException(String message) {
        super(message);
    }
}
