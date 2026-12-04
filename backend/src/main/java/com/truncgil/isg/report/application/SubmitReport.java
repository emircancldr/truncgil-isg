package com.truncgil.isg.report.application;

import com.truncgil.isg.report.domain.ReportSource;
import com.truncgil.isg.report.domain.ReportType;
import com.truncgil.isg.shared.domain.GeoJson;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;

/**
 * A new hazard report. Only type, description, position and source are required: the site and
 * the area are found from the position, unless a scanned QR code already gave the location or
 * the equipment.
 *
 * @param position the pin on the map as a GeoJSON Point
 * @param attachmentIds checked uploads: at most 5 photos and 1 video; unsafe conditions and
 *     faults need at least one photo
 */
public record SubmitReport(
        @NotNull ReportType type,
        @NotBlank @Size(max = 2000) String description,
        @NotNull GeoJson.Point position,
        @NotNull ReportSource source,
        UUID siteId,
        UUID locationId,
        UUID equipmentId,
        UUID categoryId,
        @Size(max = 200) String locationNote,
        @Size(max = 6) List<@NotNull UUID> attachmentIds) {

    List<UUID> attachments() {
        return attachmentIds == null ? List.of() : attachmentIds;
    }
}
