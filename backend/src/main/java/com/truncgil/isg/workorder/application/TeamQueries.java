package com.truncgil.isg.workorder.application;

import com.truncgil.isg.workorder.application.TeamViews.Team;
import java.util.Collection;
import java.util.List;
import java.util.UUID;

/** Unit members and their workload as a read model. Implemented with SQL. */
public interface TeamQueries {

    /** The units with their active members, ordered by unit code, managers first. */
    List<Team> teams(Collection<UUID> unitIds);
}
