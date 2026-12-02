package com.truncgil.isg.user.domain;

import com.truncgil.isg.shared.domain.UuidV7;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;

/** A single permission such as {@code report.create}. Roles are sets of permissions. */
@Entity
@Table(name = "permission")
public class Permission {

    @Id
    private UUID id;

    @Column(nullable = false, length = 100)
    private String code;

    private String description;

    protected Permission() {
    }

    public Permission(String code, String description) {
        this.id = UuidV7.generate();
        this.code = code;
        this.description = description;
    }

    public UUID getId() {
        return id;
    }

    public String getCode() {
        return code;
    }

    public String getDescription() {
        return description;
    }

    @Override
    public boolean equals(Object other) {
        return this == other || other instanceof Permission p && id.equals(p.getId());
    }

    @Override
    public int hashCode() {
        return id.hashCode();
    }
}
