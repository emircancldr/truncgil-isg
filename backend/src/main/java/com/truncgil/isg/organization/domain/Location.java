package com.truncgil.isg.organization.domain;

import com.truncgil.isg.shared.domain.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import org.hibernate.annotations.ColumnTransformer;
import org.locationtech.jts.geom.Polygon;

/**
 * A node in a site's location tree (building, floor, zone...). The ltree {@code path} holds the
 * ids of all ancestors, so a whole subtree is found with a single indexed query.
 */
@Entity
@Table(name = "location")
public class Location extends BaseEntity {

    @Column(nullable = false)
    private UUID siteId;

    private UUID parentId;

    @Column(nullable = false, updatable = false, columnDefinition = "ltree")
    @ColumnTransformer(write = "?::ltree")
    private String path;

    @Column(nullable = false, length = 32)
    private String code;

    @Column(length = 64)
    private String qrCode;

    @Column(nullable = false, length = 200)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private LocationType type;

    private Polygon area;

    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    protected Location() {
    }

    private Location(UUID siteId, UUID parentId, String parentPath, String code, String name,
            LocationType type) {
        this.siteId = siteId;
        this.parentId = parentId;
        this.code = code;
        this.name = name;
        this.type = type;
        String label = getId().toString().replace("-", "");
        this.path = parentPath == null ? label : parentPath + "." + label;
    }

    public static Location root(Site site, String code, String name, LocationType type) {
        return new Location(site.getId(), null, null, code, name, type);
    }

    public Location child(String code, String name, LocationType type) {
        return new Location(siteId, getId(), path, code, name, type);
    }

    public boolean isAncestorOf(Location other) {
        return other.path.startsWith(path + ".");
    }

    /** Ids of all ancestors and of this location, from the root down. */
    public List<UUID> pathIds() {
        return Arrays.stream(path.split("\\.")).map(Location::labelToId).toList();
    }

    public int depth() {
        return path.split("\\.").length;
    }

    private static UUID labelToId(String label) {
        return UUID.fromString(label.substring(0, 8) + "-" + label.substring(8, 12) + "-"
                + label.substring(12, 16) + "-" + label.substring(16, 20) + "-"
                + label.substring(20));
    }

    public void changeType(LocationType type) {
        this.type = type;
    }

    public void assignQrCode(String qrCode) {
        this.qrCode = qrCode;
    }

    public void defineArea(Polygon area) {
        this.area = area;
    }

    public void rename(String name) {
        this.name = name;
    }

    public void deactivate() {
        this.active = false;
    }

    public void activate() {
        this.active = true;
    }

    public UUID getSiteId() {
        return siteId;
    }

    public UUID getParentId() {
        return parentId;
    }

    public String getPath() {
        return path;
    }

    public String getCode() {
        return code;
    }

    public String getQrCode() {
        return qrCode;
    }

    public String getName() {
        return name;
    }

    public LocationType getType() {
        return type;
    }

    public Polygon getArea() {
        return area;
    }

    public boolean isActive() {
        return active;
    }
}
