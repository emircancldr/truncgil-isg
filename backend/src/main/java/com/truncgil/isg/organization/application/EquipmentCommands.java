package com.truncgil.isg.organization.application;

import com.truncgil.isg.organization.domain.Criticality;
import com.truncgil.isg.shared.domain.Codes;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.UUID;

/** Request bodies for equipment administration. */
public final class EquipmentCommands {

    private EquipmentCommands() {
    }

    /** New equipment at a location; the QR code is generated. */
    public record CreateEquipment(
            @NotNull UUID locationId,
            UUID unitId,
            @NotBlank @Size(max = 32) @Pattern(regexp = Codes.PATTERN) String code,
            @NotBlank @Size(max = 200) String name,
            @Size(max = 64) String type,
            @NotNull Criticality criticality) {
    }

    public record UpdateEquipment(
            @NotBlank @Size(max = 200) String name,
            @Size(max = 64) String type,
            @NotNull Criticality criticality,
            UUID unitId) {
    }
}
