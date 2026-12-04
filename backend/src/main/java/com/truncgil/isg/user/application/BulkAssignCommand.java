package com.truncgil.isg.user.application;

import com.truncgil.isg.user.domain.MemberRole;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;

/**
 * Grants or revokes roles and adds a unit membership for many users at once. Users are chosen
 * either by {@code userIds} or by {@code filter} (the same filters as the user list).
 */
public record BulkAssignCommand(
        @Size(max = BulkAssignService.MAX_USERS) List<@NotNull UUID> userIds,
        UserFilter filter,
        List<@NotBlank String> addRoles,
        List<@NotBlank String> removeRoles,
        @Valid UnitAssignment unit) {

    public record UnitAssignment(@NotNull UUID unitId, @NotNull MemberRole memberRole,
            @Size(max = 120) String title) {
    }

    /** How many users matched and were changed. */
    public record Result(int affectedUsers) {
    }
}
