package com.truncgil.isg.user.application;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

/** Request bodies of role administration. New roles need no code change. */
public final class RoleCommands {

    private RoleCommands() {
    }

    /** New role; the code is upper case, for example {@code SHIFT_SUPERVISOR}. */
    public record CreateRole(
            @NotBlank @Size(max = 50) @Pattern(regexp = "^[A-Z][A-Z0-9_]*$") String code,
            @NotBlank @Size(max = 100) String name,
            @NotNull List<@NotBlank String> permissions) {
    }

    public record UpdateRole(
            @NotBlank @Size(max = 100) String name,
            @NotNull List<@NotBlank String> permissions) {
    }
}
