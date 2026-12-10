package com.truncgil.isg.audit.api;

import com.truncgil.isg.audit.application.AuditLogFilter;
import com.truncgil.isg.audit.application.AuditLogQueryService;
import com.truncgil.isg.audit.application.AuditLogView;
import com.truncgil.isg.shared.application.CursorPage;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.Instant;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * The audit log, newest first: pass the {@code nextCursor} of a page as {@code before} to get
 * older entries. Entries can only be read; nobody can change or delete them.
 */
@RestController
@RequestMapping("/api/v1/admin/audit-logs")
@PreAuthorize("hasAuthority('audit.read')")
@Tag(name = "Admin: audit log")
class AuditLogController {

    private final AuditLogQueryService service;

    AuditLogController(AuditLogQueryService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(operationId = "searchAuditLogs",
            summary = "Search the audit log by actor, action, record and time")
    CursorPage<AuditLogView> search(@RequestParam(required = false) UUID actorId,
            @RequestParam(required = false) String action,
            @RequestParam(required = false) String entityType,
            @RequestParam(required = false) String entityId,
            @RequestParam(required = false) Instant from,
            @RequestParam(required = false) Instant to,
            @RequestParam(required = false) Long before,
            @RequestParam(defaultValue = "50") int limit) {
        return service.search(new AuditLogFilter(actorId, action, entityType, entityId, from, to),
                before, limit);
    }
}
