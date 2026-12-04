package com.truncgil.isg.shared.domain;

/** The client edited an outdated copy of a record (answered with 409). */
public class VersionConflictException extends RuntimeException {

    public VersionConflictException() {
        super("The record was changed by someone else. Reload and try again.");
    }
}
