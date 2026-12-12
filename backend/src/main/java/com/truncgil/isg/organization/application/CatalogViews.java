package com.truncgil.isg.organization.application;

import com.truncgil.isg.organization.domain.LocationType;
import com.truncgil.isg.organization.domain.UnitType;
import com.truncgil.isg.shared.domain.GeoJson;
import com.truncgil.isg.shared.domain.Priority;
import java.util.UUID;

/**
 * Read-only reference data for the report form and triage: active records only, without admin
 * fields.
 */
public final class CatalogViews {

    /** @param center a point inside the boundary, where the report map opens; null without one */
    public record CatalogSite(UUID id, String code, String name,
            GeoJson.MultiPolygonShape boundary, GeoJson.Point center) {
    }

    /**
     * A drawn location (building, zone, line...) for the map; locations without an area are left
     * out.
     *
     * @param depth 1 for a top-level location, growing towards the leaves
     */
    public record CatalogArea(UUID id, UUID siteId, UUID parentId, String code, String name,
            LocationType type, int depth, GeoJson.PolygonShape area) {
    }

    /**
     * @param defaultUnitId unit that usually fixes this kind of hazard, suggested in triage
     * @param defaultPriority priority suggested in triage
     */
    public record CatalogCategory(UUID id, UUID parentId, String code, String name,
            UUID defaultUnitId, Priority defaultPriority) {
    }

    /** A unit that can be given work orders. */
    public record CatalogUnit(UUID id, UUID parentId, String code, String name, UnitType type) {
    }

    /** @param locationName where the equipment stands, to tell similar names apart */
    public record CatalogEquipment(UUID id, String code, String name, UUID locationId,
            String locationName) {
    }

    private CatalogViews() {
    }
}
