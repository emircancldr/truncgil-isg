-- Test-only table used by LibraryCompatibilityTest to check Hibernate Spatial mapping.
CREATE TABLE IF NOT EXISTS spatial_probe
(
    id       uuid PRIMARY KEY,
    position geometry(Point, 4326) NOT NULL
);
