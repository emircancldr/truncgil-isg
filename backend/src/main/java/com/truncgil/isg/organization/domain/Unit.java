package com.truncgil.isg.organization.domain;

import com.truncgil.isg.shared.domain.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.util.UUID;

/** A technical unit that receives work orders (e.g. Electrical Maintenance). */
@Entity
@Table(name = "unit")
public class Unit extends BaseEntity {

    private UUID parentId;

    @Column(nullable = false, length = 32)
    private String code;

    @Column(nullable = false, length = 200)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private UnitType type;

    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    protected Unit() {
    }

    public Unit(String code, String name, UnitType type) {
        this.code = code;
        this.name = name;
        this.type = type;
    }

    public Unit subUnit(String code, String name, UnitType type) {
        Unit child = new Unit(code, name, type);
        child.parentId = getId();
        return child;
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

    public UUID getParentId() {
        return parentId;
    }

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }

    public UnitType getType() {
        return type;
    }

    public boolean isActive() {
        return active;
    }
}
