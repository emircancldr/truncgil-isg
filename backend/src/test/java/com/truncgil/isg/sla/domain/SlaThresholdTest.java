package com.truncgil.isg.sla.domain;

import static org.assertj.core.api.Assertions.assertThat;

import com.truncgil.isg.workorder.Deadline;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/**
 * A P1 work order opened at 08:00: response due 09:00, resolution due 16:00. Thresholds at fixed
 * moments, before and after the work is started and resolved.
 */
class SlaThresholdTest {

    private static final Instant OPENED = Instant.parse("2026-12-08T08:00:00Z");
    private static final Instant RESPONSE_DUE = Instant.parse("2026-12-08T09:00:00Z");
    private static final Instant RESOLUTION_DUE = Instant.parse("2026-12-08T16:00:00Z");

    @ParameterizedTest(name = "at {0} started={1} resolved={2}: {3}")
    @CsvSource(delimiter = '|', textBlock = """
            2026-12-08T08:44:59Z | false | false |
            2026-12-08T08:45:00Z | false | false | RESPONSE_WARNING
            2026-12-08T09:00:00Z | false | false | RESPONSE_WARNING RESPONSE_BREACH
            2026-12-08T09:00:00Z | true  | false |
            2026-12-08T16:00:00Z | true  | false | RESOLUTION_BREACH
            2026-12-08T23:59:59Z | true  | false | RESOLUTION_BREACH
            2026-12-09T00:00:00Z | true  | false | RESOLUTION_BREACH RESOLUTION_CRITICAL
            2026-12-09T00:00:00Z | false | false | RESPONSE_WARNING RESPONSE_BREACH RESOLUTION_BREACH RESOLUTION_CRITICAL
            2026-12-09T00:00:00Z | true  | true  |
            """)
    void thresholdsAreCrossedAtTheRightMoments(String now, boolean started, boolean resolved,
            String expected) {
        Deadline deadline = new Deadline(UUID.randomUUID(), "IE-2026-000001", UUID.randomUUID(),
                "P1", OPENED, started ? OPENED.plusSeconds(600) : null,
                resolved ? OPENED.plusSeconds(3600) : null, RESPONSE_DUE, RESOLUTION_DUE);

        List<String> crossed = Arrays.stream(SlaThreshold.values())
                .filter(t -> t.crossed(deadline, Instant.parse(now)).isPresent())
                .map(Enum::name).toList();

        assertThat(crossed).containsExactlyElementsOf(
                expected == null ? List.of() : List.of(expected.split(" ")));
    }

    @org.junit.jupiter.api.Test
    void warningNeverComesAfterTheBreachWhenTheDueDateWasMovedBack() {
        Instant dueBeforeOpening = OPENED.minusSeconds(60);
        Deadline deadline = new Deadline(UUID.randomUUID(), "IE-2026-000001", UUID.randomUUID(),
                "P2", OPENED, null, null, dueBeforeOpening, RESOLUTION_DUE);

        assertThat(SlaThreshold.RESPONSE_WARNING.crossed(deadline, OPENED))
                .contains(dueBeforeOpening);
    }

    @ParameterizedTest(name = "{0} is level {1}")
    @CsvSource({"RESPONSE_WARNING,1", "RESPONSE_BREACH,2", "RESOLUTION_BREACH,2",
        "RESOLUTION_CRITICAL,3"})
    void levelsFollowTheEscalationTable(SlaThreshold threshold, int level) {
        assertThat(threshold.level()).isEqualTo(level);
    }
}
