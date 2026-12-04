package com.truncgil.isg.shared.application;

import java.util.Optional;
import org.springframework.security.access.AccessDeniedException;

/** Gives the user of the current request. Implemented on top of Spring Security. */
public interface CurrentUserProvider {

    Optional<CurrentUser> current();

    /** The current user; fails when the request is not authenticated. */
    default CurrentUser require() {
        return current().orElseThrow(() -> new AccessDeniedException("Not authenticated"));
    }
}
