package com.truncgil.isg.workorder.application;

import com.truncgil.isg.workorder.domain.HoldReason;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** Request bodies of the work order commands. */
public final class WorkOrderCommands {

    private WorkOrderCommands() {
    }

    public record Assign(@NotNull UUID assigneeId) {
    }

    /** A reason for returning, sending back or cancelling. */
    public record Reason(@NotBlank @Size(max = 1000) String reason) {
    }

    public record Reroute(@NotNull UUID unitId) {
    }

    public record Hold(@NotNull HoldReason reason, @Size(max = 1000) String note) {
    }

    /** @param attachmentIds checked "after" photos uploaded with purpose EVIDENCE; at least one */
    public record Resolve(
            @NotBlank @Size(max = 2000) String resolutionNote,
            @NotNull @Size(max = 5) List<@NotNull UUID> attachmentIds) {
    }

    /** New due dates with the reason, for example a known delivery date of a spare part. */
    public record ChangeDueDates(
            @NotNull Instant responseDueAt,
            @NotNull Instant resolutionDueAt,
            @NotBlank @Size(max = 1000) String reason) {
    }
}
