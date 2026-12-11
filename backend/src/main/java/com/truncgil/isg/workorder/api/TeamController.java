package com.truncgil.isg.workorder.api;

import com.truncgil.isg.workorder.application.TeamService;
import com.truncgil.isg.workorder.application.TeamViews.Team;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** The people unit managers give work to. */
@RestController
@Tag(name = "Work orders")
class TeamController {

    private final TeamService teams;

    TeamController(TeamService teams) {
        this.teams = teams;
    }

    @GetMapping("/api/v1/work-orders/teams")
    @PreAuthorize("hasAuthority('workorder.assign')")
    @Operation(operationId = "listMyTeams",
            summary = "Members of the units the caller manages, with their open work",
            description = "Open work counts assigned, in progress and on hold work orders.")
    List<Team> mine() {
        return teams.mine();
    }
}
