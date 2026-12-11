package com.truncgil.isg.workorder.application;

import java.util.List;
import java.util.UUID;

/** The people a unit manager can give work to. */
public final class TeamViews {

    private TeamViews() {
    }

    /** One unit the caller manages, with its active members. */
    public record Team(UUID unitId, String unitCode, String unitName, List<TeamMember> members) {
    }

    /**
     * @param memberRole MANAGER or STAFF; both may be given work
     * @param activeWorkOrders assigned, in progress or on hold work orders, to balance the load
     */
    public record TeamMember(UUID userId, String fullName, String title, String memberRole,
            int activeWorkOrders) {
    }
}
