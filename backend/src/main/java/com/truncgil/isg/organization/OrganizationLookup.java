package com.truncgil.isg.organization;

import java.util.Optional;
import java.util.UUID;

/** Reads master data other modules need, for example to place a hazard report. */
public interface OrganizationLookup {

    /** An active site whose boundary contains the point. */
    Optional<UUID> siteContaining(double longitude, double latitude);

    boolean isActiveSite(UUID siteId);

    /** The deepest active location of the site whose area contains the point. */
    Optional<UUID> locationContaining(UUID siteId, double longitude, double latitude);

    Optional<PlaceRef> location(UUID locationId);

    Optional<EquipmentRef> equipment(UUID equipmentId);

    boolean isActiveCategory(UUID categoryId);

    /** A location with the site it belongs to. */
    record PlaceRef(UUID id, UUID siteId, String name, boolean active) {
    }

    /** An equipment with the location it stands at. */
    record EquipmentRef(UUID id, UUID locationId, String name, boolean active) {
    }
}
