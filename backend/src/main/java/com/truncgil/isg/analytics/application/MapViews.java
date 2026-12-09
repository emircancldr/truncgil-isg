package com.truncgil.isg.analytics.application;

import com.truncgil.isg.shared.domain.GeoJson;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** GeoJSON (RFC 7946) map layers (implementation plan, FR-RPR-02). */
public final class MapViews {

    private MapViews() {
    }

    /**
     * @param truncated true when more features matched than the layer returns; narrow the filters
     */
    public record FeatureCollection<P>(String type, List<Feature<P>> features, boolean truncated) {

        public static <P> FeatureCollection<P> of(List<Feature<P>> features, boolean truncated) {
            return new FeatureCollection<>("FeatureCollection", features, truncated);
        }
    }

    public record Feature<P>(String type, GeoJson.Point geometry, P properties) {

        public static <P> Feature<P> of(double lon, double lat, P properties) {
            return new Feature<>("Feature", new GeoJson.Point("Point", List.of(lon, lat)),
                    properties);
        }
    }

    /** A work order pin, coloured by status and priority on the map. */
    public record WorkOrderPin(UUID id, String woNo, String title, String status,
            String priority, String unitName, boolean overdue, Instant resolutionDueAt) {
    }

    /** Reports within about 11 metres of each other, counted together. */
    public record HeatPoint(long weight) {
    }
}
