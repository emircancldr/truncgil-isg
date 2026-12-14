package com.truncgil.isg.organization.api;

import com.truncgil.isg.organization.application.EquipmentAdminService;
import com.truncgil.isg.organization.application.EquipmentCommands.CreateEquipment;
import com.truncgil.isg.organization.application.EquipmentCommands.UpdateEquipment;
import com.truncgil.isg.organization.application.EquipmentView;
import com.truncgil.isg.shared.api.ETags;
import com.truncgil.isg.shared.api.PageResponse;
import com.truncgil.isg.shared.api.Pages;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Equipment at locations; QR codes are generated. Changes need the record's ETag in
 * {@code If-Match}.
 */
@RestController
@RequestMapping("/api/v1/admin/equipment")
@PreAuthorize("hasAuthority('admin.organization')")
@Tag(name = "Admin: equipment")
class EquipmentAdminController {

    private final EquipmentAdminService service;

    EquipmentAdminController(EquipmentAdminService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(operationId = "searchEquipment",
            summary = "Search equipment by code or name, optionally within a location")
    PageResponse<EquipmentView> search(@RequestParam(required = false) UUID locationId,
            @RequestParam(required = false) String q,
            @ParameterObject @PageableDefault(size = 50, sort = "code") Pageable pageable) {
        Pageable page = Pages.checked(pageable, "code", "name", "criticality");
        return PageResponse.from(service.search(locationId, q, page));
    }

    @GetMapping("/{id}")
    @Operation(operationId = "getEquipment")
    ResponseEntity<EquipmentView> get(@PathVariable UUID id) {
        EquipmentView view = service.get(id);
        return ETags.ok(view, view.version());
    }

    @PostMapping
    @Operation(operationId = "createEquipment", summary = "Create equipment")
    ResponseEntity<EquipmentView> create(@Valid @RequestBody CreateEquipment command) {
        EquipmentView view = service.create(command);
        return ETags.created(view.id(), view, view.version());
    }

    @PutMapping("/{id}")
    @Operation(operationId = "updateEquipment")
    ResponseEntity<EquipmentView> update(@PathVariable UUID id,
            @RequestHeader(value = HttpHeaders.IF_MATCH, required = false) String ifMatch,
            @Valid @RequestBody UpdateEquipment command) {
        EquipmentView view = service.update(id, ETags.version(ifMatch), command);
        return ETags.ok(view, view.version());
    }

    @PostMapping("/{id}/deactivate")
    @Operation(operationId = "deactivateEquipment", summary = "Deactivate equipment")
    ResponseEntity<EquipmentView> deactivate(@PathVariable UUID id,
            @RequestHeader(value = HttpHeaders.IF_MATCH, required = false) String ifMatch) {
        EquipmentView view = service.deactivate(id, ETags.version(ifMatch));
        return ETags.ok(view, view.version());
    }

    @PostMapping("/{id}/activate")
    @Operation(operationId = "activateEquipment", summary = "Reactivate equipment at an active location")
    ResponseEntity<EquipmentView> activate(@PathVariable UUID id,
            @RequestHeader(value = HttpHeaders.IF_MATCH, required = false) String ifMatch) {
        EquipmentView view = service.activate(id, ETags.version(ifMatch));
        return ETags.ok(view, view.version());
    }
}
