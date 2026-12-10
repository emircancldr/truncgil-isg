package com.truncgil.isg.organization.application;

import com.truncgil.isg.shared.domain.GeoJson;
import java.util.UUID;

/** Read-only reference data for the report form: active records only, without admin fields. */
public final class CatalogViews {

    /** @param center centroid of the boundary, where the report map opens; null without one */
    public record CatalogSite(UUID id, String code, String name,
            GeoJson.MultiPolygonShape boundary, GeoJson.Point center) {
    }

    public record CatalogCategory(UUID id, UUID parentId, String code, String name) {
    }

    /** @param locationName where the equipment stands, to tell similar names apart */
    public record CatalogEquipment(UUID id, String code, String name, UUID locationId,
            String locationName) {
    }

    private CatalogViews() {
    }
}
