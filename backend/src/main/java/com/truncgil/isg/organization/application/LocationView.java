package com.truncgil.isg.organization.application;

import com.truncgil.isg.organization.domain.Location;
import com.truncgil.isg.organization.domain.LocationType;
import com.truncgil.isg.shared.domain.GeoJson;
import java.util.UUID;

/** A location; {@code depth} is 1 for roots of the site. */
public record LocationView(UUID id, UUID siteId, UUID parentId, int depth, String code,
        String qrCode, String name, LocationType type, GeoJson.PolygonShape area, boolean active,
        Integer version) {

    static LocationView of(Location location) {
        return new LocationView(location.getId(), location.getSiteId(), location.getParentId(),
                location.depth(), location.getCode(), location.getQrCode(), location.getName(),
                location.getType(), GeoJson.PolygonShape.of(location.getArea()),
                location.isActive(), location.getVersion());
    }
}
