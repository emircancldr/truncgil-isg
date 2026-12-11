package com.truncgil.isg.workorder.infrastructure;

import com.truncgil.isg.workorder.application.TeamQueries;
import com.truncgil.isg.workorder.application.TeamViews.Team;
import com.truncgil.isg.workorder.application.TeamViews.TeamMember;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/**
 * Unit members with the number of work orders they hold now (assigned, in progress or on
 * hold). Only active users are listed: the API refuses to assign anyone else.
 */
@Component
class JdbcTeamQueries implements TeamQueries {

    private static final String TEAMS = """
            SELECT u.id AS unit_id, u.code AS unit_code, u.name AS unit_name,
                   a.id AS user_id, a.full_name, m.title, m.member_role,
                   (SELECT count(*) FROM work_order w
                    WHERE w.assignee_id = a.id
                      AND w.status IN ('ASSIGNED', 'IN_PROGRESS', 'ON_HOLD')) AS active
            FROM unit u
            JOIN unit_member m ON m.unit_id = u.id
            JOIN app_user a ON a.id = m.user_id
            WHERE u.id IN (:unitIds) AND a.status = 'ACTIVE'
            ORDER BY u.code, m.member_role, a.full_name""";

    private final JdbcClient jdbc;

    JdbcTeamQueries(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<Team> teams(Collection<UUID> unitIds) {
        Map<UUID, Team> teams = new LinkedHashMap<>();
        jdbc.sql(TEAMS).param("unitIds", unitIds).query(rs -> {
            UUID unitId = rs.getObject("unit_id", UUID.class);
            String code = rs.getString("unit_code");
            String name = rs.getString("unit_name");
            teams.computeIfAbsent(unitId, id -> new Team(id, code, name, new ArrayList<>()))
                    .members().add(new TeamMember(rs.getObject("user_id", UUID.class),
                            rs.getString("full_name"), rs.getString("title"),
                            rs.getString("member_role"), rs.getInt("active")));
        });
        return teams.values().stream()
                .map(t -> new Team(t.unitId(), t.unitCode(), t.unitName(),
                        List.copyOf(t.members())))
                .toList();
    }
}
