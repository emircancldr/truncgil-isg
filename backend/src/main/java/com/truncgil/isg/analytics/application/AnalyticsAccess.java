package com.truncgil.isg.analytics.application;

import com.truncgil.isg.shared.application.CurrentUser;
import com.truncgil.isg.shared.application.CurrentUserProvider;
import com.truncgil.isg.shared.domain.RecordScope;
import com.truncgil.isg.user.UnitMemberships;
import com.truncgil.isg.workorder.WorkOrderVisibility;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Component;

/**
 * Resolves the analytics scope of the caller (implementation plan, section 4.3): OHS
 * specialists and executives see everything, unit managers their units, others nothing (403).
 */
@Component
public class AnalyticsAccess {

    static final String ACTION = "analytics.read";

    private final CurrentUserProvider currentUser;
    private final UnitMemberships memberships;
    private final WorkOrderVisibility visibility;

    AnalyticsAccess(CurrentUserProvider currentUser, UnitMemberships memberships,
            WorkOrderVisibility visibility) {
        this.currentUser = currentUser;
        this.memberships = memberships;
        this.visibility = visibility;
    }

    /**
     * @param unitId optional unit filter
     * @throws org.springframework.security.access.AccessDeniedException without any scope
     */
    public AnalyticsScope scope(UUID unitId) {
        CurrentUser user = currentUser.require();
        if (user.scopeFor(ACTION) == RecordScope.ALL) {
            return new AnalyticsScope(true, Set.of(), unitId);
        }
        return new AnalyticsScope(false, memberships.managedUnitIds(user.id()), unitId);
    }

    /**
     * Passes when the caller has an analytics scope and may see the work order.
     *
     * @throws org.springframework.security.access.AccessDeniedException without any scope
     * @throws com.truncgil.isg.shared.domain.NotFoundException when the work order is hidden;
     *     an existing one is also written to the audit log
     */
    public void requireWorkOrder(UUID workOrderId) {
        CurrentUser user = currentUser.require();
        user.scopeFor(ACTION);
        visibility.requireVisible(workOrderId, user);
    }
}
