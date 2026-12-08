package com.truncgil.isg.audit.application;

import java.util.Optional;

/** Where the current request comes from; empty outside an HTTP request. */
public interface RequestOrigin {

    Optional<Origin> current();

    /** Client IP address and user agent; either may be null. */
    record Origin(String ipAddress, String userAgent) {
    }
}
