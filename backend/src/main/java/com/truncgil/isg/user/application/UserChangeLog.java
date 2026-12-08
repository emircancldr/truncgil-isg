package com.truncgil.isg.user.application;

import com.truncgil.isg.shared.application.AuditTrail;
import com.truncgil.isg.user.application.UserViews.UserDetail;
import com.truncgil.isg.user.domain.AppUser;
import java.util.UUID;
import java.util.function.Supplier;
import org.springframework.stereotype.Component;

/**
 * Writes user changes to the audit log with the user before and after the change. The
 * snapshots are {@link UserDetail} views, which never hold the password hash.
 */
@Component
class UserChangeLog {

    static final String ENTITY = "USER";

    private final UserAccessManager access;
    private final AuditTrail audit;

    UserChangeLog(UserAccessManager access, AuditTrail audit) {
        this.access = access;
        this.audit = audit;
    }

    /** Runs the change inside the caller's transaction and logs it. */
    UserDetail record(String action, AppUser user, Supplier<UserDetail> change) {
        UserDetail before = access.detail(user);
        UserDetail after = change.get();
        audit.changed(action, ENTITY, user.getId(), before, after);
        return after;
    }

    void created(UserDetail user) {
        audit.changed("USER_CREATED", ENTITY, user.id(), null, user);
    }

    void viewed(UUID userId) {
        audit.viewed(ENTITY, userId);
    }
}
