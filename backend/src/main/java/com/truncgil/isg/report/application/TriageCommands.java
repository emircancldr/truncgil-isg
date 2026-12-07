package com.truncgil.isg.report.application;

import com.truncgil.isg.shared.domain.Priority;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.UUID;

/** Request bodies of report triage. */
public final class TriageCommands {

    private TriageCommands() {
    }

    public record Reject(@NotBlank @Size(max = 2000) String reason) {
    }

    /** Links the report to an open work order that already covers the same hazard. */
    public record Link(@NotNull UUID workOrderId) {
    }

    /**
     * Opens a work order from the report. Category, location and equipment default to the
     * report's; P1 needs the interim measure taken until the repair.
     */
    public record Convert(
            @NotBlank @Size(max = 150) String title,
            @Size(max = 4000) String description,
            @NotNull UUID unitId,
            @NotNull Priority priority,
            @Size(max = 2000) String interimMeasure,
            UUID categoryId,
            UUID locationId,
            UUID equipmentId) {
    }
}
