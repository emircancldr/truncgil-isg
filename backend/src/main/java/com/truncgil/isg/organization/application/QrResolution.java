package com.truncgil.isg.organization.application;

import com.truncgil.isg.organization.domain.Criticality;
import com.truncgil.isg.organization.domain.LocationType;
import com.truncgil.isg.shared.domain.GeoJson;
import java.util.List;
import java.util.UUID;

/**
 * What a scanned QR label points to. For equipment the location is the place where it stands.
 *
 * @param center centre of the nearest area drawn on the map (the location's own or an
 *     ancestor's), used to place the report pin; null when no area is drawn
 */
public record QrResolution(Kind kind, LocationRef location, EquipmentRef equipment,
        GeoJson.Point center) {

    public enum Kind { LOCATION, EQUIPMENT }

    /** @param breadcrumb names from the site root down to this location */
    public record LocationRef(UUID id, UUID siteId, String code, String name, LocationType type,
            List<String> breadcrumb) {
    }

    public record EquipmentRef(UUID id, String code, String name, String type,
            Criticality criticality, UUID unitId) {
    }
}
