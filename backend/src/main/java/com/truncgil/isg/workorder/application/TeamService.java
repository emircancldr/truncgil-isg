package com.truncgil.isg.workorder.application;

import com.truncgil.isg.shared.application.CurrentUserProvider;
import com.truncgil.isg.user.UnitMemberships;
import com.truncgil.isg.workorder.application.TeamViews.Team;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** The teams of the units the caller manages, for assigning work. */
@Service
@Transactional(readOnly = true)
public class TeamService {

    private final TeamQueries queries;
    private final UnitMemberships memberships;
    private final CurrentUserProvider currentUser;

    TeamService(TeamQueries queries, UnitMemberships memberships,
            CurrentUserProvider currentUser) {
        this.queries = queries;
        this.memberships = memberships;
        this.currentUser = currentUser;
    }

    public List<Team> mine() {
        Set<UUID> units = memberships.managedUnitIds(currentUser.require().id());
        return units.isEmpty() ? List.of() : queries.teams(units);
    }
}
