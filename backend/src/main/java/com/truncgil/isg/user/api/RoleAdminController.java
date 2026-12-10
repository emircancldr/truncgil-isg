package com.truncgil.isg.user.api;

import com.truncgil.isg.shared.api.ETags;
import com.truncgil.isg.user.application.RoleAdminService;
import com.truncgil.isg.user.application.RoleCommands.CreateRole;
import com.truncgil.isg.user.application.RoleCommands.UpdateRole;
import com.truncgil.isg.user.application.RoleViews.PermissionView;
import com.truncgil.isg.user.application.RoleViews.RoleView;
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

/** Roles as permission sets. System roles are read only. */
@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasAuthority('admin.roles')")
@Tag(name = "Admin: roles")
class RoleAdminController {

    private final RoleAdminService roles;

    RoleAdminController(RoleAdminService roles) {
        this.roles = roles;
    }

    @GetMapping("/roles")
    @Operation(operationId = "listRoles")
    List<RoleView> list() {
        return roles.list();
    }

    @GetMapping("/roles/{id}")
    @Operation(operationId = "getRole")
    ResponseEntity<RoleView> get(@PathVariable UUID id) {
        RoleView role = roles.get(id);
        return ETags.ok(role, role.version());
    }

    @GetMapping("/permissions")
    @Operation(operationId = "listPermissions",
            summary = "Every permission that can be put into a role")
    List<PermissionView> permissions() {
        return roles.permissions();
    }

    @PostMapping("/roles")
    @Operation(operationId = "createRole", summary = "Create a custom role")
    ResponseEntity<RoleView> create(@Valid @RequestBody CreateRole command) {
        RoleView role = roles.create(command);
        return ETags.created(role.id(), role, role.version());
    }

    @PutMapping("/roles/{id}")
    @Operation(operationId = "updateRole",
            summary = "Rename a custom role and replace its permissions")
    ResponseEntity<RoleView> update(@PathVariable UUID id,
            @RequestHeader(value = HttpHeaders.IF_MATCH, required = false) String ifMatch,
            @Valid @RequestBody UpdateRole command) {
        RoleView role = roles.update(id, ETags.version(ifMatch), command);
        return ETags.ok(role, role.version());
    }
}
