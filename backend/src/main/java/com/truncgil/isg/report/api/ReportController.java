package com.truncgil.isg.report.api;

import com.truncgil.isg.report.application.ReportFilter;
import com.truncgil.isg.report.application.ReportQueryService;
import com.truncgil.isg.report.application.ReportService;
import com.truncgil.isg.report.application.ReportViews.ReportDetail;
import com.truncgil.isg.report.application.ReportViews.ReportSummary;
import com.truncgil.isg.report.application.ReportViews.SubmitResult;
import com.truncgil.isg.report.application.SubmitReport;
import com.truncgil.isg.report.domain.ReportStatus;
import com.truncgil.isg.report.domain.ReportType;
import com.truncgil.isg.shared.api.ETags;
import com.truncgil.isg.shared.api.PageResponse;
import com.truncgil.isg.shared.api.Pages;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.net.URI;
import java.time.Instant;
import java.util.Set;
import java.util.UUID;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/reports")
@Tag(name = "Reports", description = "Hazard reports")
class ReportController {

    static final String REPLAYED_HEADER = "Idempotent-Replayed";

    private final ReportService reports;
    private final ReportQueryService queries;

    ReportController(ReportService reports, ReportQueryService queries) {
        this.reports = reports;
        this.queries = queries;
    }

    @PostMapping
    @PreAuthorize("hasAuthority('report.create')")
    @Operation(operationId = "submitReport",
            summary = "Send a hazard report", description = "Generate one Idempotency-Key "
            + "(UUID) per report and resend with the same key; a resend returns the first "
            + "report with the Idempotent-Replayed header instead of creating a second one.")
    ResponseEntity<ReportDetail> submit(
            @Parameter(required = true) @RequestHeader("Idempotency-Key") UUID idempotencyKey,
            @Valid @RequestBody SubmitReport command) {
        SubmitResult result = reports.submit(idempotencyKey, command);
        ReportDetail report = result.report();
        return ResponseEntity.created(URI.create("/api/v1/reports/" + report.id()))
                .header(REPLAYED_HEADER, Boolean.toString(result.replayed()))
                .body(report);
    }

    @GetMapping
    @PreAuthorize("hasAuthority('report.review')")
    @Operation(operationId = "searchReports",
            summary = "All reports for the OHS specialists, newest first",
            description = "status may be repeated to list several states; q searches the "
                    + "description with Turkish word stems; locationId includes every location "
                    + "below it. sort=createdAt,asc lists the longest waiting first.")
    PageResponse<ReportSummary> search(
            @RequestParam(required = false) Set<ReportStatus> status,
            @RequestParam(required = false) ReportType type,
            @RequestParam(required = false) UUID siteId,
            @RequestParam(required = false) UUID locationId,
            @RequestParam(required = false) UUID categoryId,
            @RequestParam(required = false) Instant from,
            @RequestParam(required = false) Instant to,
            @RequestParam(required = false) String q,
            @ParameterObject @PageableDefault(size = 50) Pageable pageable) {
        ReportFilter filter = new ReportFilter(status, type, siteId, locationId, categoryId,
                from, to, q, null);
        return PageResponse.from(queries.search(filter, Pages.checked(pageable, "createdAt")));
    }

    @GetMapping("/{id}")
    @Operation(operationId = "getReport",
            summary = "One report; only its reporter and OHS specialists can see it")
    ResponseEntity<ReportDetail> get(@PathVariable UUID id) {
        ReportDetail report = queries.get(id);
        return ETags.ok(report, report.version());
    }
}
