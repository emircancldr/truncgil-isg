package com.truncgil.isg.shared.domain;

import java.util.ArrayList;
import java.util.List;
import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.Geometry;
import org.locationtech.jts.geom.GeometryFactory;
import org.locationtech.jts.geom.LinearRing;
import org.locationtech.jts.geom.Polygon;
import org.locationtech.jts.geom.PrecisionModel;

/**
 * GeoJSON (RFC 7946) geometries used by the API and their JTS counterparts in WGS 84
 * (SRID 4326). Coordinates are {@code [longitude, latitude]}. Invalid shapes are rejected with
 * the {@code INVALID_GEOMETRY} code.
 */
public final class GeoJson {

    public static final int SRID = 4326;
    private static final GeometryFactory FACTORY = new GeometryFactory(new PrecisionModel(), SRID);
    private static final String INVALID = "INVALID_GEOMETRY";

    private GeoJson() {
    }

    /** A point; {@code coordinates} is {@code [lon, lat]}. */
    public record Point(String type, List<Double> coordinates) {

        public org.locationtech.jts.geom.Point toJts() {
            requireType(type, "Point");
            return FACTORY.createPoint(coordinate(coordinates));
        }

        public static Point of(org.locationtech.jts.geom.Point point) {
            return new Point("Point", List.of(point.getX(), point.getY()));
        }

        /**
         * A point to open a map on or drop a pin at: the centroid when it lies on the shape,
         * else a point inside it. The centroid of a building round a courtyard, or of a site in
         * several parts, can fall outside.
         */
        public static Point inside(Geometry shape) {
            org.locationtech.jts.geom.Point centroid = shape.getCentroid();
            return of(shape.contains(centroid) ? centroid : shape.getInteriorPoint());
        }
    }

    /** A polygon: an outer ring followed by optional holes, each ring closed. */
    public record PolygonShape(String type, List<List<List<Double>>> coordinates) {

        public Polygon toJts() {
            requireType(type, "Polygon");
            return polygon(coordinates);
        }

        public static PolygonShape of(Polygon polygon) {
            return polygon == null ? null : new PolygonShape("Polygon", rings(polygon));
        }
    }

    /** A multi polygon, used for site boundaries. */
    public record MultiPolygonShape(String type, List<List<List<List<Double>>>> coordinates) {

        public org.locationtech.jts.geom.MultiPolygon toJts() {
            requireType(type, "MultiPolygon");
            if (coordinates == null || coordinates.isEmpty()) {
                throw invalid("A multi polygon needs at least one polygon.");
            }
            Polygon[] polygons = coordinates.stream().map(GeoJson::polygon).toArray(Polygon[]::new);
            return valid(FACTORY.createMultiPolygon(polygons));
        }

        public static MultiPolygonShape of(org.locationtech.jts.geom.MultiPolygon multi) {
            if (multi == null) {
                return null;
            }
            List<List<List<List<Double>>>> polygons = new ArrayList<>();
            for (int i = 0; i < multi.getNumGeometries(); i++) {
                polygons.add(rings((Polygon) multi.getGeometryN(i)));
            }
            return new MultiPolygonShape("MultiPolygon", polygons);
        }
    }

    private static Polygon polygon(List<List<List<Double>>> rings) {
        if (rings == null || rings.isEmpty()) {
            throw invalid("A polygon needs an outer ring.");
        }
        LinearRing shell = ring(rings.getFirst());
        LinearRing[] holes = rings.subList(1, rings.size()).stream()
                .map(GeoJson::ring).toArray(LinearRing[]::new);
        return valid(FACTORY.createPolygon(shell, holes));
    }

    private static LinearRing ring(List<List<Double>> positions) {
        if (positions == null || positions.size() < 4) {
            throw invalid("A ring needs at least four positions.");
        }
        Coordinate[] coordinates = positions.stream().map(GeoJson::coordinate)
                .toArray(Coordinate[]::new);
        if (!coordinates[0].equals2D(coordinates[coordinates.length - 1])) {
            throw invalid("A ring must end where it starts.");
        }
        return FACTORY.createLinearRing(coordinates);
    }

    private static Coordinate coordinate(List<Double> position) {
        if (position == null || position.size() < 2 || position.get(0) == null
                || position.get(1) == null) {
            throw invalid("A position must be [longitude, latitude].");
        }
        double lon = position.get(0);
        double lat = position.get(1);
        if (lon < -180 || lon > 180 || lat < -90 || lat > 90) {
            throw invalid("Longitude must be within ±180 and latitude within ±90.");
        }
        return new Coordinate(lon, lat);
    }

    private static List<List<List<Double>>> rings(Polygon polygon) {
        List<List<List<Double>>> rings = new ArrayList<>();
        rings.add(positions(polygon.getExteriorRing().getCoordinates()));
        for (int i = 0; i < polygon.getNumInteriorRing(); i++) {
            rings.add(positions(polygon.getInteriorRingN(i).getCoordinates()));
        }
        return rings;
    }

    private static List<List<Double>> positions(Coordinate[] coordinates) {
        List<List<Double>> positions = new ArrayList<>();
        for (Coordinate c : coordinates) {
            positions.add(List.of(c.getX(), c.getY()));
        }
        return positions;
    }

    private static <G extends Geometry> G valid(G geometry) {
        if (!geometry.isValid()) {
            throw invalid("The shape crosses itself or its holes are outside it.");
        }
        return geometry;
    }

    private static void requireType(String actual, String expected) {
        if (!expected.equals(actual)) {
            throw invalid("Expected a GeoJSON " + expected + ".");
        }
    }

    private static BusinessRuleException invalid(String message) {
        return new BusinessRuleException(INVALID, message);
    }
}
