package com.truncgil.isg.workorder.api;

import com.truncgil.isg.shared.api.ETags;
import com.truncgil.isg.shared.api.PageResponse;
import com.truncgil.isg.shared.api.Pages;
import com.truncgil.isg.shared.domain.Priority;
import com.truncgil.isg.workorder.application.WorkOrderCommands.Assign;
import com.truncgil.isg.workorder.application.WorkOrderCommands.ChangeDueDates;
import com.truncgil.isg.workorder.application.WorkOrderCommands.Hold;
import com.truncgil.isg.workorder.application.WorkOrderCommands.Reason;
import com.truncgil.isg.workorder.application.WorkOrderCommands.Reroute;
import com.truncgil.isg.workorder.application.WorkOrderCommands.Resolve;
import com.truncgil.isg.workorder.application.WorkOrderFilter;
import com.truncgil.isg.workorder.application.WorkOrderQueryService;
import com.truncgil.isg.workorder.application.WorkOrderService;
import com.truncgil.isg.workorder.application.WorkOrderViews.WorkOrderDetail;
import com.truncgil.isg.workorder.application.WorkOrderViews.WorkOrderSummary;
import com.truncgil.isg.workorder.domain.WorkOrderStatus;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.Set;
import java.util.UUID;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Work orders and their state commands (implementation plan, section 5.4). Every command needs
 * the ETag of the work order in {@code If-Match}; a stale one answers 409.
 */
@RestController
@RequestMapping("/api/v1/work-orders")
@Tag(name = "Work orders")
class WorkOrderController {

    private static final String IF_MATCH = HttpHeaders.IF_MATCH;

    private final WorkOrderService commands;
    private final WorkOrderQueryService queries;

    WorkOrderController(WorkOrderService commands, WorkOrderQueryService queries) {
        this.commands = commands;
        this.queries = queries;
    }

    @GetMapping
    @Operation(operationId = "searchWorkOrders",
            summary = "Work orders in the caller's scope, most urgent first",
            description = "status may be repeated to list several states; overdue=true lists "
                    + "only work that is late; q finds text in the number or title.")
    PageResponse<WorkOrderSummary> search(
            @RequestParam(required = false) Set<WorkOrderStatus> status,
            @RequestParam(required = false) UUID unitId,
            @RequestParam(required = false) Priority priority,
            @RequestParam(required = false) UUID assigneeId,
            @RequestParam(defaultValue = "false") boolean overdue,
            @RequestParam(required = false) String q,
            @PageableDefault(size = 50, sort = "resolutionDueAt", direction = Sort.Direction.ASC)
            @ParameterObject Pageable pageable) {
        return PageResponse.from(queries.search(
                new WorkOrderFilter(status, unitId, priority, assigneeId, overdue, q),
                Pages.checked(pageable, "resolutionDueAt", "responseDueAt", "createdAt",
                        "priority")));
    }

    @GetMapping("/{id}")
    @Operation(operationId = "getWorkOrder")
    ResponseEntity<WorkOrderDetail> get(@PathVariable UUID id) {
        return ok(queries.get(id));
    }

    @PostMapping("/{id}/assign")
    @Operation(operationId = "assignWorkOrder",
            summary = "Unit manager assigns or reassigns the work to a unit member")
    ResponseEntity<WorkOrderDetail> assign(@PathVariable UUID id,
            @RequestHeader(value = IF_MATCH, required = false) String ifMatch,
            @Valid @RequestBody Assign command) {
        return ok(commands.assign(id, ETags.version(ifMatch), command));
    }

    @PostMapping("/{id}/return")
    @Operation(operationId = "returnWorkOrder",
            summary = "Unit manager returns the work to OHS with a reason")
    ResponseEntity<WorkOrderDetail> returnToOhs(@PathVariable UUID id,
            @RequestHeader(value = IF_MATCH, required = false) String ifMatch,
            @Valid @RequestBody Reason command) {
        return ok(commands.returnToOhs(id, ETags.version(ifMatch), command));
    }

    @PostMapping("/{id}/reroute")
    @Operation(operationId = "rerouteWorkOrder",
            summary = "OHS sends a returned work order to another unit")
    ResponseEntity<WorkOrderDetail> reroute(@PathVariable UUID id,
            @RequestHeader(value = IF_MATCH, required = false) String ifMatch,
            @Valid @RequestBody Reroute command) {
        return ok(commands.reroute(id, ETags.version(ifMatch), command));
    }

    @PostMapping("/{id}/start")
    @Operation(operationId = "startWorkOrder", summary = "The assignee starts the work")
    ResponseEntity<WorkOrderDetail> start(@PathVariable UUID id,
            @RequestHeader(value = IF_MATCH, required = false) String ifMatch) {
        return ok(commands.start(id, ETags.version(ifMatch)));
    }

    @PostMapping("/{id}/hold")
    @Operation(operationId = "holdWorkOrder",
            summary = "Pause the work with a reason; the SLA clock keeps running")
    ResponseEntity<WorkOrderDetail> hold(@PathVariable UUID id,
            @RequestHeader(value = IF_MATCH, required = false) String ifMatch,
            @Valid @RequestBody Hold command) {
        return ok(commands.hold(id, ETags.version(ifMatch), command));
    }

    @PostMapping("/{id}/resume")
    @Operation(operationId = "resumeWorkOrder")
    ResponseEntity<WorkOrderDetail> resume(@PathVariable UUID id,
            @RequestHeader(value = IF_MATCH, required = false) String ifMatch) {
        return ok(commands.resume(id, ETags.version(ifMatch)));
    }

    @PostMapping("/{id}/resolve")
    @Operation(operationId = "resolveWorkOrder", summary = "The assignee finishes the repair",
            description = "Needs a resolution note and at least one \"after\" photo uploaded "
                    + "with purpose EVIDENCE.")
    ResponseEntity<WorkOrderDetail> resolve(@PathVariable UUID id,
            @RequestHeader(value = IF_MATCH, required = false) String ifMatch,
            @Valid @RequestBody Resolve command) {
        return ok(commands.resolve(id, ETags.version(ifMatch), command));
    }

    @PostMapping("/{id}/verify")
    @Operation(operationId = "verifyWorkOrder",
            summary = "OHS accepts the repair and closes the work order and its reports")
    ResponseEntity<WorkOrderDetail> verify(@PathVariable UUID id,
            @RequestHeader(value = IF_MATCH, required = false) String ifMatch) {
        return ok(commands.verify(id, ETags.version(ifMatch)));
    }

    @PostMapping("/{id}/reopen")
    @Operation(operationId = "reopenWorkOrder",
            summary = "OHS sends the work back to the same person with a reason")
    ResponseEntity<WorkOrderDetail> reopen(@PathVariable UUID id,
            @RequestHeader(value = IF_MATCH, required = false) String ifMatch,
            @Valid @RequestBody Reason command) {
        return ok(commands.reopen(id, ETags.version(ifMatch), command));
    }

    @PostMapping("/{id}/cancel")
    @Operation(operationId = "cancelWorkOrder",
            summary = "OHS cancels the work order; its reports go back to review")
    ResponseEntity<WorkOrderDetail> cancel(@PathVariable UUID id,
            @RequestHeader(value = IF_MATCH, required = false) String ifMatch,
            @Valid @RequestBody Reason command) {
        return ok(commands.cancel(id, ETags.version(ifMatch), command));
    }

    @PostMapping("/{id}/due-dates")
    @Operation(operationId = "changeDueDates", summary = "OHS moves the due dates with a reason")
    ResponseEntity<WorkOrderDetail> changeDueDates(@PathVariable UUID id,
            @RequestHeader(value = IF_MATCH, required = false) String ifMatch,
            @Valid @RequestBody ChangeDueDates command) {
        return ok(commands.changeDueDates(id, ETags.version(ifMatch), command));
    }

    private static ResponseEntity<WorkOrderDetail> ok(WorkOrderDetail detail) {
        return ETags.ok(detail, detail.version());
    }
}
