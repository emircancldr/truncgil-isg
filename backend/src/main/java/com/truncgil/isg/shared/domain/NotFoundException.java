package com.truncgil.isg.shared.domain;

/**
 * The requested record does not exist or is outside the caller's scope (answered with 404).
 */
public class NotFoundException extends RuntimeException {

    public NotFoundException(String resource, Object id) {
        super(resource + " not found: " + id);
    }
}
