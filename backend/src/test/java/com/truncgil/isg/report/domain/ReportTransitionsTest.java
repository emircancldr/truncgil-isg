package com.truncgil.isg.report.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Arrays;
import java.util.Set;
import java.util.stream.Stream;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;

/** Report life cycle of the implementation plan (section 5.2), every pair of states. */
class ReportTransitionsTest {

    private static final Set<String> PLAN = Set.of(
            "SUBMITTED>UNDER_REVIEW", "UNDER_REVIEW>CONVERTED", "UNDER_REVIEW>DUPLICATE",
            "UNDER_REVIEW>REJECTED", "CONVERTED>UNDER_REVIEW", "CONVERTED>CLOSED",
            "DUPLICATE>UNDER_REVIEW", "DUPLICATE>CLOSED");

    static Stream<Arguments> everyPair() {
        return Arrays.stream(ReportStatus.values()).flatMap(from ->
                Arrays.stream(ReportStatus.values()).map(to -> Arguments.of(from, to)));
    }

    @ParameterizedTest(name = "{0} -> {1}")
    @MethodSource("everyPair")
    void onlyPlannedChangesAreAllowed(ReportStatus from, ReportStatus to) {
        assertThat(ReportTransitions.allowed(from, to)).isEqualTo(PLAN.contains(from + ">" + to));
    }
}
