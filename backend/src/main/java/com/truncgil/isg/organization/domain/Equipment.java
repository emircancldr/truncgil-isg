package com.truncgil.isg.organization.domain;

import com.truncgil.isg.shared.domain.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.util.UUID;

/** An equipment at a location, maintained by a unit. Can be identified by its QR label. */
@Entity
@Table(name = "equipment")
public class Equipment extends BaseEntity {

    @Column(nullable = false)
    private UUID locationId;

    private UUID unitId;

    @Column(nullable = false, length = 32)
    private String code;

    @Column(length = 64)
    private String qrCode;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(length = 64)
    private String type;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Criticality criticality = Criticality.MEDIUM;

    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    protected Equipment() {
    }

    public Equipment(Location location, String code, String name) {
        this.locationId = location.getId();
        this.code = code;
        this.name = name;
    }

    public void maintainedBy(Unit unit) {
        this.unitId = unit == null ? null : unit.getId();
    }

    public void classify(String type, Criticality criticality) {
        this.type = type;
        this.criticality = criticality;
    }

    public void assignQrCode(String qrCode) {
        this.qrCode = qrCode;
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

    public UUID getLocationId() {
        return locationId;
    }

    public UUID getUnitId() {
        return unitId;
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

    public String getType() {
        return type;
    }

    public Criticality getCriticality() {
        return criticality;
    }

    public boolean isActive() {
        return active;
    }
}
