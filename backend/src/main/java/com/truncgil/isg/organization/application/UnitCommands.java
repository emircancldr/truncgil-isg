package com.truncgil.isg.organization.application;

import com.truncgil.isg.organization.domain.UnitType;
import com.truncgil.isg.shared.domain.Codes;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.UUID;

/** Request bodies for unit administration. */
public final class UnitCommands {

    private UnitCommands() {
    }

    /** New unit; {@code parentId} makes it a sub unit, for example a team of a department. */
    public record CreateUnit(
            @NotBlank @Size(max = 32) @Pattern(regexp = Codes.PATTERN) String code,
            @NotBlank @Size(max = 200) String name,
            @NotNull UnitType type,
            UUID parentId) {
    }

    public record RenameUnit(@NotBlank @Size(max = 200) String name) {
    }
}
