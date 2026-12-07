package com.truncgil.isg.workorder.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.truncgil.isg.shared.domain.Priority;
import java.time.Instant;
import java.util.EnumSet;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;

/** Conditions of the commands, beyond the transition table. */
class WorkOrderTest {

    private static final Set<WorkOrderActor> OHS = EnumSet.of(WorkOrderActor.OHS_SPECIALIST);
    private static final Set<WorkOrderActor> MANAGER = EnumSet.of(WorkOrderActor.UNIT_MANAGER);
    private static final Set<WorkOrderActor> ASSIGNEE = EnumSet.of(WorkOrderActor.ASSIGNEE);
    private static final Instant NOW = Instant.parse("2026-12-07T08:00:00Z");

    private final UUID unit = UUID.randomUUID();
    private final UUID staff = UUID.randomUUID();
    private final UUID manager = UUID.randomUUID();

    @Test
    void p1NeedsAnInterimMeasure() {
        assertThatThrownBy(() -> WorkOrder.open(opening(Priority.P1, " "), OHS))
                .extracting("code").isEqualTo("INTERIM_MEASURE_REQUIRED");
        assertThat(WorkOrder.open(opening(Priority.P1, "Pano kilitlendi"), OHS).getStatus())
                .isEqualTo(WorkOrderStatus.OPEN);
    }

    @Test
    void reassignmentEndsTheCurrentAssignment() {
        WorkOrder wo = assigned();
        UUID other = UUID.randomUUID();

        assertThatThrownBy(() -> wo.assign(staff, manager, NOW, MANAGER))
                .extracting("code").isEqualTo("SAME_ASSIGNEE");
        wo.assign(other, manager, NOW.plusSeconds(60), MANAGER);

        assertThat(wo.getAssigneeId()).isEqualTo(other);
        assertThat(wo.getAssignments()).hasSize(2);
        assertThat(wo.getAssignments().getFirst().getEndReason()).isEqualTo("REASSIGNED");
        assertThat(wo.currentAssignment()).hasValueSatisfying(
                a -> assertThat(a.getAssigneeId()).isEqualTo(other));
    }

    @Test
    void returnNeedsAReasonAndClearsTheAssignee() {
        WorkOrder wo = assigned();

        assertThatThrownBy(() -> wo.returnToOhs("", NOW, MANAGER))
                .extracting("code").isEqualTo("REASON_REQUIRED");
        wo.returnToOhs("Mekanik bakımın işi", NOW, MANAGER);

        assertThat(wo.getStatus()).isEqualTo(WorkOrderStatus.RETURNED);
        assertThat(wo.getAssigneeId()).isNull();
        assertThat(wo.getAssignments().getFirst().getEndReason()).isEqualTo("Mekanik bakımın işi");
        assertThatThrownBy(() -> wo.reroute(unit, OHS)).extracting("code").isEqualTo("SAME_UNIT");
    }

    @Test
    void holdNeedsANoteForOtherAndResumeClosesIt() {
        WorkOrder wo = started();

        assertThatThrownBy(() -> wo.hold(HoldReason.OTHER, null, staff, NOW, ASSIGNEE))
                .extracting("code").isEqualTo("NOTE_REQUIRED");
        wo.hold(HoldReason.MATERIAL, null, staff, NOW, ASSIGNEE);
        wo.resume(NOW.plusSeconds(3600), MANAGER);

        assertThat(wo.getHolds()).singleElement()
                .satisfies(h -> assertThat(h.getEndedAt()).isEqualTo(NOW.plusSeconds(3600)));
        assertThat(wo.getStatus()).isEqualTo(WorkOrderStatus.IN_PROGRESS);
    }

    @Test
    void resolvingNeedsANoteAndAnAfterPhoto() {
        WorkOrder wo = started();

        assertThatThrownBy(() -> wo.resolve("Kablo değişti", 0, NOW, ASSIGNEE))
                .extracting("code").isEqualTo("EVIDENCE_REQUIRED");
        assertThatThrownBy(() -> wo.resolve(" ", 1, NOW, ASSIGNEE))
                .extracting("code").isEqualTo("RESOLUTION_NOTE_REQUIRED");
        wo.resolve("Kablo değişti", 1, NOW, ASSIGNEE);

        assertThat(wo.getStatus()).isEqualTo(WorkOrderStatus.RESOLVED);
        assertThat(wo.getResolvedAt()).isEqualTo(NOW);
    }

    @Test
    void sendingBackCountsAndVerifyingCloses() {
        WorkOrder wo = started();
        wo.resolve("İlk deneme", 1, NOW, ASSIGNEE);

        wo.reopen("Kablo hâlâ açıkta", OHS);
        assertThat(wo.getStatus()).isEqualTo(WorkOrderStatus.IN_PROGRESS);
        assertThat(wo.getAssigneeId()).isEqualTo(staff);
        assertThat(wo.getReopenCount()).isEqualTo(1);

        wo.resolve("Kanal içine alındı", 1, NOW, ASSIGNEE);
        wo.verify(manager, NOW.plusSeconds(60), OHS);
        assertThat(wo.getStatus()).isEqualTo(WorkOrderStatus.CLOSED);
        assertThat(wo.getClosedAt()).isEqualTo(NOW.plusSeconds(60));
        assertThat(wo.currentAssignment()).isEmpty();
    }

    @Test
    void cancellingEndsTheHoldAndTheAssignment() {
        WorkOrder wo = started();
        wo.hold(HoldReason.CONTRACTOR, null, staff, NOW, ASSIGNEE);

        wo.cancel("Hat söküldü", NOW.plusSeconds(60), OHS);

        assertThat(wo.getStatus()).isEqualTo(WorkOrderStatus.CANCELLED);
        assertThat(wo.openHold()).isEmpty();
        assertThat(wo.currentAssignment()).isEmpty();
    }

    private WorkOrder assigned() {
        WorkOrder wo = WorkOrder.open(opening(Priority.P3, null), OHS);
        wo.assign(staff, manager, NOW, MANAGER);
        return wo;
    }

    private WorkOrder started() {
        WorkOrder wo = assigned();
        wo.start(NOW, ASSIGNEE);
        return wo;
    }

    private WorkOrder.Opening opening(Priority priority, String interim) {
        return new WorkOrder.Opening("IE-2026-000001", "Açık kablo", null, priority, unit, null,
                null, null, UUID.randomUUID(), NOW.plusSeconds(3600), NOW.plusSeconds(7200),
                interim);
    }
}
