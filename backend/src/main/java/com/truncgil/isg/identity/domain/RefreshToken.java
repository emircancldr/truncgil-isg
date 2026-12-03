package com.truncgil.isg.identity.domain;

import com.truncgil.isg.shared.domain.UuidV7;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

/**
 * One refresh token of a session. Only the SHA-256 hash of the token is stored. Tokens issued
 * from the same login share a family; refreshing revokes the presented token and records the one
 * that replaced it.
 */
@Entity
@Table(name = "refresh_token")
public class RefreshToken {

    @Id
    private UUID id;

    @Column(nullable = false, updatable = false)
    private UUID userId;

    @Column(nullable = false, updatable = false)
    private UUID familyId;

    @Column(nullable = false, updatable = false, length = 64)
    private String tokenHash;

    private UUID deviceId;

    @Column(nullable = false, updatable = false)
    private Instant expiresAt;

    private Instant revokedAt;

    private UUID replacedBy;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    protected RefreshToken() {
    }

    private RefreshToken(UUID userId, UUID familyId, String tokenHash, Instant now, Duration ttl) {
        this.id = UuidV7.generate();
        this.userId = userId;
        this.familyId = familyId;
        this.tokenHash = tokenHash;
        this.createdAt = now;
        this.expiresAt = now.plus(ttl);
    }

    public static RefreshToken issue(UUID userId, UUID familyId, String tokenHash, Instant now,
            Duration ttl) {
        return new RefreshToken(userId, familyId, tokenHash, now, ttl);
    }

    public boolean isRevoked() {
        return revokedAt != null;
    }

    public boolean isExpiredAt(Instant now) {
        return !expiresAt.isAfter(now);
    }

    /** Marks this token as used: it was exchanged for {@code nextTokenId}. */
    public void replaceWith(UUID nextTokenId, Instant now) {
        revoke(now);
        this.replacedBy = nextTokenId;
    }

    public void revoke(Instant now) {
        if (revokedAt == null) {
            revokedAt = now;
        }
    }

    public UUID getId() {
        return id;
    }

    public UUID getUserId() {
        return userId;
    }

    public UUID getFamilyId() {
        return familyId;
    }

    public String getTokenHash() {
        return tokenHash;
    }

    public UUID getDeviceId() {
        return deviceId;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public Instant getRevokedAt() {
        return revokedAt;
    }

    public UUID getReplacedBy() {
        return replacedBy;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    @Override
    public boolean equals(Object other) {
        return this == other || other instanceof RefreshToken token && id.equals(token.getId());
    }

    @Override
    public int hashCode() {
        return id.hashCode();
    }
}
