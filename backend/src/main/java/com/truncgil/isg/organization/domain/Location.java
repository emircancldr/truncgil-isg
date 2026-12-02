package com.truncgil.isg.organization.domain;

import com.truncgil.isg.shared.domain.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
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
