package com.truncgil.isg.organization.domain;

import com.truncgil.isg.shared.domain.BaseEntity;
import com.truncgil.isg.shared.domain.Priority;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.util.UUID;

/** Hazard category. May suggest a default unit and priority for triage. */
@Entity
@Table(name = "category")
public class Category extends BaseEntity {

    private UUID parentId;

    @Column(nullable = false, length = 32)
    private String code;

    @Column(nullable = false, length = 200)
    private String name;

    private UUID defaultUnitId;

    @Enumerated(EnumType.STRING)
    @Column(length = 2)
    private Priority defaultPriority;

    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    protected Category() {
    }

    public Category(String code, String name) {
        this.code = code;
        this.name = name;
    }

    public Category subCategory(String code, String name) {
        Category child = new Category(code, name);
        child.parentId = getId();
        return child;
    }

    public void routeTo(Unit unit, Priority priority) {
        this.defaultUnitId = unit == null ? null : unit.getId();
        this.defaultPriority = priority;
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

    public UUID getDefaultUnitId() {
        return defaultUnitId;
    }

    public Priority getDefaultPriority() {
        return defaultPriority;
    }

    public boolean isActive() {
        return active;
    }
}
