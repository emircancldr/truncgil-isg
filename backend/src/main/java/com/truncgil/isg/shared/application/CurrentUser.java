package com.truncgil.isg.shared.application;

import com.truncgil.isg.shared.domain.RecordScope;
import java.util.Set;
import java.util.UUID;
import org.springframework.security.access.AccessDeniedException;

/** The signed-in user as seen by use cases: id and granted permissions and roles. */
public record CurrentUser(UUID id, Set<String> authorities) {

    public CurrentUser {
        authorities = Set.copyOf(authorities);
    }

    public boolean has(String permission) {
        return authorities.contains(permission);
    }

    /**
     * Widest scope the user has for the action, for example {@code scopeFor("workorder.read")}.
     *
     * @throws AccessDeniedException when the user has no scope at all for it
     */
    public RecordScope scopeFor(String action) {
        return RecordScope.resolve(authorities, action)
                .orElseThrow(() -> new AccessDeniedException("No scope for " + action));
    }
}
