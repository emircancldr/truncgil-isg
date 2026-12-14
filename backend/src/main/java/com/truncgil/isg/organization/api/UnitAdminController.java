package com.truncgil.isg.organization.api;

import com.truncgil.isg.organization.application.UnitAdminService;
import com.truncgil.isg.organization.application.UnitCommands.CreateUnit;
import com.truncgil.isg.organization.application.UnitCommands.RenameUnit;
import com.truncgil.isg.organization.application.UnitView;
import com.truncgil.isg.shared.api.ETags;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Units that receive work orders. Changes need the record's ETag in {@code If-Match}. */
@RestController
@RequestMapping("/api/v1/admin/units")
@PreAuthorize("hasAuthority('admin.organization')")
@Tag(name = "Admin: units")
class UnitAdminController {

    private final UnitAdminService service;

    UnitAdminController(UnitAdminService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(operationId = "listUnits")
    List<UnitView> list() {
        return service.list();
    }

    @GetMapping("/{id}")
    @Operation(operationId = "getUnit")
    ResponseEntity<UnitView> get(@PathVariable UUID id) {
        UnitView view = service.get(id);
        return ETags.ok(view, view.version());
    }

    @PostMapping
    @Operation(operationId = "createUnit", summary = "Create a unit or a sub unit")
    ResponseEntity<UnitView> create(@Valid @RequestBody CreateUnit command) {
        UnitView view = service.create(command);
        return ETags.created(view.id(), view, view.version());
    }

    @PutMapping("/{id}")
    @Operation(operationId = "updateUnit")
    ResponseEntity<UnitView> update(@PathVariable UUID id,
            @RequestHeader(value = HttpHeaders.IF_MATCH, required = false) String ifMatch,
            @Valid @RequestBody RenameUnit command) {
        UnitView view = service.rename(id, ETags.version(ifMatch), command);
        return ETags.ok(view, view.version());
    }

    @PostMapping("/{id}/deactivate")
    @Operation(operationId = "deactivateUnit",
            summary = "Deactivate a unit without active sub units")
    ResponseEntity<UnitView> deactivate(@PathVariable UUID id,
            @RequestHeader(value = HttpHeaders.IF_MATCH, required = false) String ifMatch) {
        UnitView view = service.deactivate(id, ETags.version(ifMatch));
        return ETags.ok(view, view.version());
    }

    @PostMapping("/{id}/activate")
    @Operation(operationId = "activateUnit", summary = "Reactivate a unit under an active parent")
    ResponseEntity<UnitView> activate(@PathVariable UUID id,
            @RequestHeader(value = HttpHeaders.IF_MATCH, required = false) String ifMatch) {
        UnitView view = service.activate(id, ETags.version(ifMatch));
        return ETags.ok(view, view.version());
    }
}
