package com.truncgil.isg.shared.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.within;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.locationtech.jts.geom.Polygon;

class GeoJsonTest {

    private static final List<List<Double>> SQUARE = List.of(
            List.of(29.0, 41.0), List.of(29.001, 41.0), List.of(29.001, 41.001),
            List.of(29.0, 41.001), List.of(29.0, 41.0));

    @Test
    void polygonRoundTripsWithLongitudeFirst() {
        Polygon polygon = new GeoJson.PolygonShape("Polygon", List.of(SQUARE)).toJts();

        assertThat(polygon.getSRID()).isEqualTo(4326);
        assertThat(polygon.getCoordinates()[1].getX()).isEqualTo(29.001);
        assertThat(GeoJson.PolygonShape.of(polygon).coordinates()).containsExactly(SQUARE);
    }

    @Test
    void multiPolygonRoundTrips() {
        var shape = new GeoJson.MultiPolygonShape("MultiPolygon", List.of(List.of(SQUARE)));

        assertThat(GeoJson.MultiPolygonShape.of(shape.toJts())).isEqualTo(shape);
    }

    @Test
    void theInsidePointStaysOnTheShape() {
        Polygon square = new GeoJson.PolygonShape("Polygon", List.of(SQUARE)).toJts();
        List<Double> centre = GeoJson.Point.inside(square).coordinates();
        assertThat(centre.get(0)).isCloseTo(29.0005, within(1e-9));
        assertThat(centre.get(1)).isCloseTo(41.0005, within(1e-9));

        // A building round a courtyard: its centroid lies in the courtyard.
        var hole = List.of(List.of(29.0002, 41.0002), List.of(29.0008, 41.0002),
                List.of(29.0008, 41.0008), List.of(29.0002, 41.0008), List.of(29.0002, 41.0002));
        Polygon ring = new GeoJson.PolygonShape("Polygon", List.of(SQUARE, hole)).toJts();
        GeoJson.Point inside = GeoJson.Point.inside(ring);
        assertThat(ring.contains(new GeoJson.Point("Point", inside.coordinates()).toJts())).isTrue();
    }

    @Test
    void rejectsOpenRingsSelfIntersectionsAndWrongTypes() {
        var open = List.of(List.of(29.0, 41.0), List.of(29.1, 41.0), List.of(29.1, 41.1),
                List.of(29.0, 41.1));
        var bowTie = List.of(List.of(29.0, 41.0), List.of(29.1, 41.1), List.of(29.1, 41.0),
                List.of(29.0, 41.1), List.of(29.0, 41.0));

        assertThatThrownBy(() -> new GeoJson.PolygonShape("Polygon", List.of(open)).toJts())
                .extracting("code").isEqualTo("INVALID_GEOMETRY");
        assertThatThrownBy(() -> new GeoJson.PolygonShape("Polygon", List.of(bowTie)).toJts())
                .extracting("code").isEqualTo("INVALID_GEOMETRY");
        assertThatThrownBy(() -> new GeoJson.PolygonShape("Point", List.of(SQUARE)).toJts())
                .extracting("code").isEqualTo("INVALID_GEOMETRY");
    }

    @Test
    void rejectsCoordinatesOutsideTheEarth() {
        var swapped = List.of(List.of(41.0, 200.0), List.of(41.1, 200.0), List.of(41.1, 200.1),
                List.of(41.0, 200.0));

        assertThatThrownBy(() -> new GeoJson.PolygonShape("Polygon", List.of(swapped)).toJts())
                .extracting("code").isEqualTo("INVALID_GEOMETRY");
    }
}
