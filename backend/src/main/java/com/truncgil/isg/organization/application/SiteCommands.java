package com.truncgil.isg.organization.application;

import com.truncgil.isg.shared.domain.Codes;
import com.truncgil.isg.shared.domain.GeoJson;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Request bodies for site administration. */
public final class SiteCommands {

    private SiteCommands() {
    }

    /** New site; the boundary is drawn on the satellite map as a GeoJSON MultiPolygon. */
    public record CreateSite(
            @NotBlank @Size(max = 32) @Pattern(regexp = Codes.PATTERN) String code,
            @NotBlank @Size(max = 200) String name,
            @Size(max = 500) String address,
            @Valid GeoJson.MultiPolygonShape boundary) {
    }

    public record UpdateSite(
            @NotBlank @Size(max = 200) String name,
            @Size(max = 500) String address,
            @Valid GeoJson.MultiPolygonShape boundary) {
    }
}
