package com.truncgil.isg.shared.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Set;
import org.junit.jupiter.api.Test;

class RecordScopeTest {

    @Test
    void widestScopeWins() {
        assertThat(RecordScope.resolve(
                Set.of("workorder.read.own", "workorder.read.unit"), "workorder.read"))
                .contains(RecordScope.UNIT);
        assertThat(RecordScope.resolve(
                Set.of("workorder.read.unit", "workorder.read.all"), "workorder.read"))
                .contains(RecordScope.ALL);
        assertThat(RecordScope.resolve(Set.of("workorder.read.own"), "workorder.read"))
                .contains(RecordScope.OWN);
    }

    @Test
    void noMatchingPermissionMeansNoScope() {
        assertThat(RecordScope.resolve(Set.of("report.read.own"), "workorder.read")).isEmpty();
    }
}
