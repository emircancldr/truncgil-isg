package com.truncgil.isg.report.api;

import com.truncgil.isg.report.application.TriageCommands.Convert;
import com.truncgil.isg.report.application.TriageCommands.Link;
import com.truncgil.isg.report.application.TriageCommands.Reject;
import com.truncgil.isg.report.application.TriageService.TriageResult;
import com.truncgil.isg.report.application.TriageService;
import com.truncgil.isg.shared.api.ETags;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Report triage for OHS specialists. Every command needs the report's ETag in
 * {@code If-Match}; the response carries the new one.
 */
@RestController
@RequestMapping("/api/v1/reports/{id}")
@PreAuthorize("hasAuthority('report.review')")
@Tag(name = "Reports")
class TriageController {

    private static final String IF_MATCH = HttpHeaders.IF_MATCH;

    private final TriageService triage;

    TriageController(TriageService triage) {
        this.triage = triage;
    }

    @PostMapping("/review")
    @Operation(operationId = "reviewReport", summary = "Open a new report for review")
    ResponseEntity<TriageResult> review(@PathVariable UUID id,
            @RequestHeader(value = IF_MATCH, required = false) String ifMatch) {
        return ok(triage.review(id, ETags.version(ifMatch)));
    }

    @PostMapping("/reject")
    @Operation(operationId = "rejectReport",
            summary = "Reject a report under review with a reason for the reporter")
    ResponseEntity<TriageResult> reject(@PathVariable UUID id,
            @RequestHeader(value = IF_MATCH, required = false) String ifMatch,
            @Valid @RequestBody Reject command) {
        return ok(triage.reject(id, ETags.version(ifMatch), command));
    }

    @PostMapping("/link")
    @Operation(operationId = "linkReport",
            summary = "Link a report under review to an open work order as a duplicate")
    ResponseEntity<TriageResult> link(@PathVariable UUID id,
            @RequestHeader(value = IF_MATCH, required = false) String ifMatch,
            @Valid @RequestBody Link command) {
        return ok(triage.link(id, ETags.version(ifMatch), command));
    }

    @PostMapping("/convert")
    @Operation(operationId = "convertReport",
            summary = "Open a work order from a report under review",
            description = "Due dates follow the SLA policy of the priority; P1 needs an "
                    + "interim measure.")
    ResponseEntity<TriageResult> convert(@PathVariable UUID id,
            @RequestHeader(value = IF_MATCH, required = false) String ifMatch,
            @Valid @RequestBody Convert command) {
        return ok(triage.convert(id, ETags.version(ifMatch), command));
    }

    private static ResponseEntity<TriageResult> ok(TriageResult result) {
        return ETags.ok(result, result.report().version());
    }
}
