package com.truncgil.isg.report.application;

import com.truncgil.isg.organization.OrganizationLookup;
import com.truncgil.isg.organization.OrganizationLookup.EquipmentRef;
import com.truncgil.isg.organization.OrganizationLookup.PlaceRef;
import com.truncgil.isg.shared.domain.BusinessRuleException;
import java.util.UUID;
import org.locationtech.jts.geom.Point;
import org.springframework.stereotype.Component;

/**
 * Decides where a report belongs. A location or equipment from a QR code wins; otherwise the
 * site comes from the request or from the site boundary around the pin, and the area is the
 * deepest drawn area containing the pin (PostGIS ST_Contains). The area may stay empty when
 * the pin is outside every drawn area.
 */
@Component
class PlaceResolver {

    private final OrganizationLookup organization;

    PlaceResolver(OrganizationLookup organization) {
        this.organization = organization;
    }

    record Place(UUID siteId, UUID locationId, UUID equipmentId) {
    }

    Place resolve(SubmitReport command, Point position) {
        UUID equipmentId = command.equipmentId();
        UUID locationId = command.locationId();
        if (equipmentId != null) {
            EquipmentRef equipment = organization.equipment(equipmentId)
                    .filter(EquipmentRef::active)
                    .orElseThrow(() -> invalid("INVALID_EQUIPMENT",
                            "The equipment is not active."));
            if (locationId == null) {
                locationId = equipment.locationId();
            }
        }
        if (locationId != null) {
            PlaceRef location = organization.location(locationId)
                    .filter(PlaceRef::active)
                    .orElseThrow(() -> invalid("INVALID_LOCATION", "The location is not active."));
            if (command.siteId() != null && !command.siteId().equals(location.siteId())) {
                throw invalid("INVALID_LOCATION", "The location belongs to another site.");
            }
            return new Place(location.siteId(), locationId, equipmentId);
        }
        UUID siteId = command.siteId() != null ? activeSite(command.siteId())
                : organization.siteContaining(position.getX(), position.getY())
                        .orElseThrow(() -> invalid("OUTSIDE_SITE",
                                "The pin is outside every site. Move it onto the site map."));
        UUID area = organization.locationContaining(siteId, position.getX(), position.getY())
                .orElse(null);
        return new Place(siteId, area, null);
    }

    private UUID activeSite(UUID siteId) {
        if (!organization.isActiveSite(siteId)) {
            throw invalid("INVALID_SITE", "The site is not active.");
        }
        return siteId;
    }

    private static BusinessRuleException invalid(String code, String message) {
        return new BusinessRuleException(code, message);
    }
}
