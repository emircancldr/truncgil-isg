package com.truncgil.isg;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;
import org.locationtech.jts.geom.Point;

/** Test-only entity with a PostGIS point, backed by db/test-migration. */
@Entity
@Table(name = "spatial_probe")
public class SpatialProbe {

    @Id
    private UUID id;

    @Column(nullable = false)
    private Point position;

    protected SpatialProbe() {
    }

    SpatialProbe(UUID id, Point position) {
        this.id = id;
        this.position = position;
    }

    UUID getId() {
        return id;
    }

    Point getPosition() {
        return position;
    }
}
