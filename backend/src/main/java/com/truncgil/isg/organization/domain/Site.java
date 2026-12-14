package com.truncgil.isg.organization.domain;

import com.truncgil.isg.shared.domain.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import org.locationtech.jts.geom.MultiPolygon;

/** A production site (plant). Root of the location tree. */
@Entity
@Table(name = "site")
public class Site extends BaseEntity {

    @Column(nullable = false, length = 32)
    private String code;

    @Column(nullable = false, length = 200)
    private String name;

    private String address;

    private MultiPolygon boundary;

    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    protected Site() {
    }

    public Site(String code, String name) {
        this.code = code;
        this.name = name;
    }

    public void updateDetails(String name, String address) {
        this.name = name;
        this.address = address;
    }

    public void defineBoundary(MultiPolygon boundary) {
        this.boundary = boundary;
    }

    public void deactivate() {
        this.active = false;
    }

    public void activate() {
        this.active = true;
    }

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }

    public String getAddress() {
        return address;
    }

    public MultiPolygon getBoundary() {
        return boundary;
    }

    public boolean isActive() {
        return active;
    }
}
