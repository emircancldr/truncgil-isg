package com.truncgil.isg.workorder.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.truncgil.isg.shared.domain.ConflictException;
import com.truncgil.isg.shared.domain.ForbiddenException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;

/**
 * Checks the transition table against the implementation plan (section 5.4), written out here
 * once more on purpose: every command against every state and every role.
 */
class WorkOrderCommandTableTest {

    /** Command: allowed starting states, target state, allowed actors. "-" means no work order. */
    private static final Map<String, String[]> PLAN = Map.ofEntries(
            Map.entry("CREATE", new String[] {"-", "OPEN", "OHS_SPECIALIST"}),
            Map.entry("ASSIGN", new String[] {"OPEN", "ASSIGNED", "UNIT_MANAGER"}),
            Map.entry("REASSIGN", new String[] {"ASSIGNED", "ASSIGNED", "UNIT_MANAGER"}),
            Map.entry("RETURN", new String[] {"OPEN ASSIGNED", "RETURNED", "UNIT_MANAGER"}),
            Map.entry("REROUTE", new String[] {"RETURNED", "OPEN", "OHS_SPECIALIST"}),
            Map.entry("START", new String[] {"ASSIGNED", "IN_PROGRESS", "ASSIGNEE"}),
            Map.entry("HOLD", new String[] {"IN_PROGRESS", "ON_HOLD", "ASSIGNEE UNIT_MANAGER"}),
            Map.entry("RESUME", new String[] {"ON_HOLD", "IN_PROGRESS", "ASSIGNEE UNIT_MANAGER"}),
            Map.entry("RESOLVE", new String[] {"IN_PROGRESS", "RESOLVED", "ASSIGNEE"}),
            Map.entry("VERIFY", new String[] {"RESOLVED", "CLOSED", "OHS_SPECIALIST"}),
            Map.entry("REOPEN", new String[] {"RESOLVED", "IN_PROGRESS", "OHS_SPECIALIST"}),
            Map.entry("CANCEL", new String[] {
                "OPEN ASSIGNED IN_PROGRESS ON_HOLD RESOLVED RETURNED", "CANCELLED",
                "OHS_SPECIALIST"}));

    static Stream<Arguments> everyCommandInEveryState() {
        List<WorkOrderStatus> states = new ArrayList<>(Arrays.asList(WorkOrderStatus.values()));
        states.add(null);
        return Arrays.stream(WorkOrderCommand.values())
                .flatMap(c -> states.stream().map(s -> Arguments.of(c, s)));
    }

    static Stream<Arguments> everyCommandForEveryActor() {
        return Arrays.stream(WorkOrderCommand.values()).flatMap(c ->
                Arrays.stream(WorkOrderActor.values()).map(a -> Arguments.of(c, a)));
    }

    @ParameterizedTest(name = "{0} from {1}")
    @MethodSource("everyCommandInEveryState")
    void stateRulesFollowThePlan(WorkOrderCommand command, WorkOrderStatus state) {
        boolean expected = planned(command, 0).contains(state == null ? "-" : state.name());
        Set<WorkOrderActor> rightActor = command.actors();

        assertThat(command.allowedFrom(state)).isEqualTo(expected);
        if (expected) {
            assertThat(command.check(state, rightActor).name()).isEqualTo(planned(command, 1)
                    .iterator().next());
        } else {
            assertThatThrownBy(() -> command.check(state, rightActor))
                    .isInstanceOf(ConflictException.class)
                    .extracting("code").isEqualTo("INVALID_TRANSITION");
        }
    }

    @ParameterizedTest(name = "{0} by {1}")
    @MethodSource("everyCommandForEveryActor")
    void roleRulesFollowThePlan(WorkOrderCommand command, WorkOrderActor actor) {
        boolean expected = planned(command, 2).contains(actor.name());
        WorkOrderStatus validState = command.from().stream().findFirst().orElse(null);

        assertThat(command.permits(EnumSet.of(actor))).isEqualTo(expected);
        if (!expected) {
            assertThatThrownBy(() -> command.check(validState, EnumSet.of(actor)))
                    .isInstanceOf(ForbiddenException.class);
        }
    }

    @ParameterizedTest(name = "{0} by nobody")
    @MethodSource("commands")
    void usersWithoutAnyPartAreAlwaysForbidden(WorkOrderCommand command) {
        assertThatThrownBy(() -> command.check(WorkOrderStatus.OPEN,
                EnumSet.noneOf(WorkOrderActor.class)))
                .isInstanceOf(ForbiddenException.class);
    }

    static Stream<WorkOrderCommand> commands() {
        return Arrays.stream(WorkOrderCommand.values());
    }

    private static Set<String> planned(WorkOrderCommand command, int column) {
        return Arrays.stream(PLAN.get(command.name())[column].split(" "))
                .collect(Collectors.toSet());
    }
}
