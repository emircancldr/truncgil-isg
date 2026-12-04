package com.truncgil.isg.organization.application;

import com.truncgil.isg.organization.domain.LocationType;
import com.truncgil.isg.shared.domain.Codes;
import com.truncgil.isg.shared.domain.GeoJson;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.UUID;

/** Request bodies for location administration. */
public final class LocationCommands {

    private LocationCommands() {
    }

    /**
     * New location. Without {@code parentId} it is a root of the site (usually a building). The
     * tree path and the QR code are generated.
     */
    public record CreateLocation(
            @NotNull UUID siteId,
            UUID parentId,
            @NotBlank @Size(max = 32) @Pattern(regexp = Codes.PATTERN) String code,
            @NotBlank @Size(max = 200) String name,
            @NotNull LocationType type,
            @Valid GeoJson.PolygonShape area) {
    }

    public record UpdateLocation(
            @NotBlank @Size(max = 200) String name,
            @NotNull LocationType type,
            @Valid GeoJson.PolygonShape area) {
    }
}
