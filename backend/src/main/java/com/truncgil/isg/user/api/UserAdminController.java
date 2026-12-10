package com.truncgil.isg.user.api;

import com.truncgil.isg.shared.api.ETags;
import com.truncgil.isg.shared.api.PageResponse;
import com.truncgil.isg.shared.api.Pages;
import com.truncgil.isg.user.application.BulkAssignCommand;
import com.truncgil.isg.user.application.BulkAssignService;
import com.truncgil.isg.user.application.UserAccessAdminService;
import com.truncgil.isg.user.application.UserAdminService;
import com.truncgil.isg.user.application.UserCommands.CreateUser;
import com.truncgil.isg.user.application.UserCommands.SetMembership;
import com.truncgil.isg.user.application.UserCommands.SetRoles;
import com.truncgil.isg.user.application.UserCommands.UpdateUser;
import com.truncgil.isg.user.application.UserFilter;
import com.truncgil.isg.user.application.UserViews.TemporaryPassword;
import com.truncgil.isg.user.application.UserViews.UserDetail;
import com.truncgil.isg.user.application.UserViews.UserSummary;
import com.truncgil.isg.user.domain.UserStatus;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** User administration. Profile changes need the record's ETag in {@code If-Match}. */
@RestController
@RequestMapping("/api/v1/admin/users")
@PreAuthorize("hasAuthority('admin.users')")
@Tag(name = "Admin: users")
class UserAdminController {

    private final UserAdminService users;
    private final UserAccessAdminService access;
    private final BulkAssignService bulk;

    UserAdminController(UserAdminService users, UserAccessAdminService access,
            BulkAssignService bulk) {
        this.users = users;
        this.access = access;
        this.bulk = bulk;
    }

    @GetMapping
    @Operation(operationId = "searchUsers",
            summary = "Search users by name, employee number or e-mail")
    PageResponse<UserSummary> search(@RequestParam(required = false) String q,
            @RequestParam(required = false) UserStatus status,
            @RequestParam(required = false) UUID unitId,
            @RequestParam(required = false) String roleCode,
            @ParameterObject @PageableDefault(size = 50, sort = "fullName") Pageable pageable) {
        return PageResponse.from(users.search(new UserFilter(q, status, unitId, roleCode),
                Pages.checked(pageable, "fullName", "employeeNo", "lastLoginAt", "status")));
    }

    @GetMapping("/{id}")
    @Operation(operationId = "getUser")
    ResponseEntity<UserDetail> get(@PathVariable UUID id) {
        UserDetail user = users.get(id);
        return ETags.ok(user, user.version());
    }

    @PostMapping
    @Operation(operationId = "createUser",
            summary = "Create a user", description = "Returns a temporary password once; "
            + "the user must change it at first login.")
    ResponseEntity<TemporaryPassword> create(@Valid @RequestBody CreateUser command) {
        TemporaryPassword result = users.create(command);
        return ETags.created(result.user().id(), result, result.user().version());
    }

    @PutMapping("/{id}")
    @Operation(operationId = "updateUser")
    ResponseEntity<UserDetail> update(@PathVariable UUID id,
            @RequestHeader(value = HttpHeaders.IF_MATCH, required = false) String ifMatch,
            @Valid @RequestBody UpdateUser command) {
        UserDetail user = users.update(id, ETags.version(ifMatch), command);
        return ETags.ok(user, user.version());
    }

    @PostMapping("/{id}/deactivate")
    @Operation(operationId = "deactivateUser",
            summary = "Deactivate a user and end all of their sessions")
    ResponseEntity<UserDetail> deactivate(@PathVariable UUID id,
            @RequestHeader(value = HttpHeaders.IF_MATCH, required = false) String ifMatch) {
        UserDetail user = users.deactivate(id, ETags.version(ifMatch));
        return ETags.ok(user, user.version());
    }

    @PostMapping("/{id}/activate")
    @Operation(operationId = "activateUser",
            summary = "Activate a user again and lift a login lock")
    ResponseEntity<UserDetail> activate(@PathVariable UUID id,
            @RequestHeader(value = HttpHeaders.IF_MATCH, required = false) String ifMatch) {
        UserDetail user = users.activate(id, ETags.version(ifMatch));
        return ETags.ok(user, user.version());
    }

    @PostMapping("/{id}/reset-password")
    @Operation(operationId = "resetUserPassword",
            summary = "Set a temporary password and end all sessions of the user")
    TemporaryPassword resetPassword(@PathVariable UUID id) {
        return users.resetPassword(id);
    }

    @PutMapping("/{id}/roles")
    @Operation(operationId = "setUserRoles",
            summary = "Replace the system roles granted directly; EMPLOYEE is always kept")
    UserDetail setRoles(@PathVariable UUID id, @Valid @RequestBody SetRoles command) {
        return access.setRoles(id, command);
    }

    @PutMapping("/{id}/units/{unitId}")
    @Operation(operationId = "putUserMembership",
            summary = "Add the user to a unit or change the unit role")
    UserDetail putMembership(@PathVariable UUID id, @PathVariable UUID unitId,
            @Valid @RequestBody SetMembership command) {
        return access.putMembership(id, unitId, command);
    }

    @DeleteMapping("/{id}/units/{unitId}")
    @Operation(operationId = "removeUserMembership")
    UserDetail removeMembership(@PathVariable UUID id, @PathVariable UUID unitId) {
        return access.removeMembership(id, unitId);
    }

    @PostMapping("/bulk-assign")
    @ResponseStatus(HttpStatus.OK)
    @Operation(operationId = "bulkAssignUsers",
            summary = "Grant or revoke roles and assign a unit for many users at once")
    BulkAssignCommand.Result bulkAssign(@Valid @RequestBody BulkAssignCommand command) {
        return bulk.assign(command);
    }
}
