package com.truncgil.isg.organization.api;

import com.truncgil.isg.organization.application.LocationAdminService;
import com.truncgil.isg.organization.application.LocationCommands.CreateLocation;
import com.truncgil.isg.organization.application.LocationCommands.UpdateLocation;
import com.truncgil.isg.organization.application.LocationView;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Location tree of a site; paths and QR codes are generated. Changes need the record's ETag in
 * {@code If-Match}.
 */
@RestController
@RequestMapping("/api/v1/admin/locations")
@PreAuthorize("hasAuthority('admin.organization')")
@Tag(name = "Admin: locations")
class LocationAdminController {

    private final LocationAdminService service;

    LocationAdminController(LocationAdminService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(operationId = "getLocationTree",
            summary = "Location tree of a site, parents before children")
    List<LocationView> tree(@RequestParam UUID siteId) {
        return service.tree(siteId);
    }

    @GetMapping("/{id}")
    @Operation(operationId = "getLocation")
    ResponseEntity<LocationView> get(@PathVariable UUID id) {
        LocationView view = service.get(id);
        return ETags.ok(view, view.version());
    }

    @PostMapping
    @Operation(operationId = "createLocation",
            summary = "Create a location; the area is a GeoJSON Polygon")
    ResponseEntity<LocationView> create(@Valid @RequestBody CreateLocation command) {
        LocationView view = service.create(command);
        return ETags.created(view.id(), view, view.version());
    }

    @PutMapping("/{id}")
    @Operation(operationId = "updateLocation")
    ResponseEntity<LocationView> update(@PathVariable UUID id,
            @RequestHeader(value = HttpHeaders.IF_MATCH, required = false) String ifMatch,
            @Valid @RequestBody UpdateLocation command) {
        LocationView view = service.update(id, ETags.version(ifMatch), command);
        return ETags.ok(view, view.version());
    }

    @PostMapping("/{id}/deactivate")
    @Operation(operationId = "deactivateLocation",
            summary = "Deactivate a location without active sub locations and equipment")
    ResponseEntity<LocationView> deactivate(@PathVariable UUID id,
            @RequestHeader(value = HttpHeaders.IF_MATCH, required = false) String ifMatch) {
        LocationView view = service.deactivate(id, ETags.version(ifMatch));
        return ETags.ok(view, view.version());
    }

    @PostMapping("/{id}/activate")
    @Operation(operationId = "activateLocation", summary = "Reactivate a location under an active parent")
    ResponseEntity<LocationView> activate(@PathVariable UUID id,
            @RequestHeader(value = HttpHeaders.IF_MATCH, required = false) String ifMatch) {
        LocationView view = service.activate(id, ETags.version(ifMatch));
        return ETags.ok(view, view.version());
    }
}
