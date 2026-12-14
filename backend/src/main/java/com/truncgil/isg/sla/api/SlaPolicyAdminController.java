package com.truncgil.isg.sla.api;

import com.truncgil.isg.shared.api.ETags;
import com.truncgil.isg.sla.application.SlaPolicyAdminService.SlaPolicyView;
import com.truncgil.isg.sla.application.SlaPolicyAdminService.UpdateSlaPolicy;
import com.truncgil.isg.sla.application.SlaPolicyAdminService;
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
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** SLA times per priority. Changes need the policy's version in {@code If-Match}. */
@RestController
@RequestMapping("/api/v1/admin/sla-policies")
@PreAuthorize("hasAuthority('admin.settings')")
@Tag(name = "Admin: SLA policies")
class SlaPolicyAdminController {

    private final SlaPolicyAdminService service;

    SlaPolicyAdminController(SlaPolicyAdminService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(operationId = "listAdminSlaPolicies",
            summary = "The SLA policy of every priority with its version, P1 first")
    List<SlaPolicyView> list() {
        return service.list();
    }

    @PutMapping("/{id}")
    @Operation(operationId = "updateSlaPolicy",
            summary = "Change the times for work orders opened from now on")
    ResponseEntity<SlaPolicyView> update(@PathVariable UUID id,
            @RequestHeader(value = HttpHeaders.IF_MATCH, required = false) String ifMatch,
            @Valid @RequestBody UpdateSlaPolicy command) {
        SlaPolicyView view = service.update(id, ETags.version(ifMatch), command);
        return ETags.ok(view, view.version());
    }
}
