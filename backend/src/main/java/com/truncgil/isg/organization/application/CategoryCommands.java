package com.truncgil.isg.organization.application;

import com.truncgil.isg.shared.domain.Codes;
import com.truncgil.isg.shared.domain.Priority;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.UUID;

/** Request bodies for hazard category administration. */
public final class CategoryCommands {

    private CategoryCommands() {
    }

    /**
     * New category. {@code defaultUnitId} and {@code defaultPriority} are suggested to the OHS
     * specialist during triage.
     */
    public record CreateCategory(
            @NotBlank @Size(max = 32) @Pattern(regexp = Codes.PATTERN) String code,
            @NotBlank @Size(max = 200) String name,
            UUID parentId,
            UUID defaultUnitId,
            Priority defaultPriority) {
    }

    public record UpdateCategory(
            @NotBlank @Size(max = 200) String name,
            UUID defaultUnitId,
            Priority defaultPriority) {
    }
}
