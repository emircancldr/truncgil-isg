package com.truncgil.isg.user.domain;

import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

/** A system role granted to a user, with who granted it and when. */
@Entity
@Table(name = "user_role")
public class UserRole {

    @EmbeddedId
    private UserRoleId id;

    private UUID grantedBy;

    @Column(nullable = false)
    private Instant grantedAt;

    protected UserRole() {
    }

    public UserRole(AppUser user, Role role, UUID grantedBy, Instant grantedAt) {
        this.id = new UserRoleId(user.getId(), role.getId());
        this.grantedBy = grantedBy;
        this.grantedAt = grantedAt;
    }

    public UserRoleId getId() {
        return id;
    }

    public UUID getGrantedBy() {
        return grantedBy;
    }

    public Instant getGrantedAt() {
        return grantedAt;
    }
}
