package com.truncgil.isg.analytics.api;

import com.truncgil.isg.analytics.application.AnalyticsSettings;
import com.truncgil.isg.analytics.application.ExportFilter;
import com.truncgil.isg.analytics.application.WorkOrderExportService;
import com.truncgil.isg.shared.domain.Priority;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Filtered work order lists as Excel files. */
@RestController
@RequestMapping("/api/v1/exports")
@PreAuthorize(AnalyticsPermissions.ANY)
@Tag(name = "Exports")
class ExportController {

    static final String XLSX =
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

    private final WorkOrderExportService service;
    private final AnalyticsSettings settings;
    private final Clock clock;

    ExportController(WorkOrderExportService service, AnalyticsSettings settings, Clock clock) {
        this.service = service;
        this.settings = settings;
        this.clock = clock;
    }

    @GetMapping(value = "/work-orders.xlsx", produces = XLSX)
    @Operation(operationId = "exportWorkOrders",
            summary = "Work orders in the caller's scope as an Excel file, newest first",
            description = "Same filters as the work order list; from and to limit the opening "
                    + "time. Above 10000 rows the request is refused with EXPORT_TOO_LARGE.")
    ResponseEntity<byte[]> workOrders(@RequestParam(required = false) String status,
            @RequestParam(required = false) Priority priority,
            @RequestParam(required = false) UUID unitId,
            @RequestParam(defaultValue = "false") boolean overdue,
            @RequestParam(required = false) Instant from,
            @RequestParam(required = false) Instant to) {
        byte[] file = service.export(new ExportFilter(status,
                priority == null ? null : priority.name(), overdue, from, to), unitId);
        String name = "is-emirleri-" + LocalDate.now(clock.withZone(settings.zone())) + ".xlsx";
        return Downloads.file(file, XLSX, name);
    }
}
