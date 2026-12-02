package com.truncgil.isg.user.domain;

import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

/**
 * Membership of a user in a unit. Unit roles (manager, staff) come from here and only cover that
 * unit's records. The unit is referenced by id because it belongs to the organization module.
 */
@Entity
@Table(name = "unit_member")
public class UnitMember {

    @EmbeddedId
    private UnitMemberId id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private MemberRole memberRole;

    @Column(length = 120)
    private String title;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    protected UnitMember() {
    }

    public UnitMember(UUID unitId, AppUser user, MemberRole memberRole, String title,
            Instant createdAt) {
        this.id = new UnitMemberId(unitId, user.getId());
        this.memberRole = memberRole;
        this.title = title;
        this.createdAt = createdAt;
    }

    public void changeRole(MemberRole memberRole, String title) {
        this.memberRole = memberRole;
        this.title = title;
    }

    public UnitMemberId getId() {
        return id;
    }

    public MemberRole getMemberRole() {
        return memberRole;
    }

    public String getTitle() {
        return title;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
