package com.truncgil.isg.organization.api;

import com.truncgil.isg.organization.application.SiteAdminService;
import com.truncgil.isg.organization.application.SiteCommands.CreateSite;
import com.truncgil.isg.organization.application.SiteCommands.UpdateSite;
import com.truncgil.isg.organization.application.SiteView;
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

/** Production sites and their boundaries. Changes need the record's ETag in {@code If-Match}. */
@RestController
@RequestMapping("/api/v1/admin/sites")
@PreAuthorize("hasAuthority('admin.organization')")
@Tag(name = "Admin: sites")
class SiteAdminController {

    private final SiteAdminService service;

    SiteAdminController(SiteAdminService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(operationId = "listSites")
    List<SiteView> list() {
        return service.list();
    }

    @GetMapping("/{id}")
    @Operation(operationId = "getSite")
    ResponseEntity<SiteView> get(@PathVariable UUID id) {
        SiteView view = service.get(id);
        return ETags.ok(view, view.version());
    }

    @PostMapping
    @Operation(operationId = "createSite",
            summary = "Create a site; the boundary is a GeoJSON MultiPolygon")
    ResponseEntity<SiteView> create(@Valid @RequestBody CreateSite command) {
        SiteView view = service.create(command);
        return ETags.created(view.id(), view, view.version());
    }

    @PutMapping("/{id}")
    @Operation(operationId = "updateSite")
    ResponseEntity<SiteView> update(@PathVariable UUID id,
            @RequestHeader(value = HttpHeaders.IF_MATCH, required = false) String ifMatch,
            @Valid @RequestBody UpdateSite command) {
        SiteView view = service.update(id, ETags.version(ifMatch), command);
        return ETags.ok(view, view.version());
    }

    @PostMapping("/{id}/deactivate")
    @Operation(operationId = "deactivateSite", summary = "Deactivate a site")
    ResponseEntity<SiteView> deactivate(@PathVariable UUID id,
            @RequestHeader(value = HttpHeaders.IF_MATCH, required = false) String ifMatch) {
        SiteView view = service.deactivate(id, ETags.version(ifMatch));
        return ETags.ok(view, view.version());
    }

    @PostMapping("/{id}/activate")
    @Operation(operationId = "activateSite", summary = "Reactivate a site")
    ResponseEntity<SiteView> activate(@PathVariable UUID id,
            @RequestHeader(value = HttpHeaders.IF_MATCH, required = false) String ifMatch) {
        SiteView view = service.activate(id, ETags.version(ifMatch));
        return ETags.ok(view, view.version());
    }
}
