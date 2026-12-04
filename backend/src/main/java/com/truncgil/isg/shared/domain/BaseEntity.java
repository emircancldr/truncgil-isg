package com.truncgil.isg.shared.domain;

import jakarta.persistence.Column;
import jakarta.persistence.EntityListeners;
import jakarta.persistence.Id;
import jakarta.persistence.MappedSuperclass;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.UUID;

/**
 * Base class for updatable records: UUIDv7 id, audit columns and optimistic locking version.
 * The id is assigned on construction; a {@code null} version marks the entity as new.
 */
@MappedSuperclass
@EntityListeners(AuditListener.class)
public abstract class BaseEntity {

    @Id
    private UUID id;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @Column(updatable = false)
    private UUID createdBy;

    @Column(nullable = false)
    private Instant updatedAt;

    private UUID updatedBy;

    @Version
    private Integer version;

    protected BaseEntity() {
        this.id = UuidV7.generate();
    }

    void markCreated(UUID by, Instant at) {
        this.createdAt = at;
        this.createdBy = by;
        this.updatedAt = at;
        this.updatedBy = by;
    }

    void markUpdated(UUID by, Instant at) {
        this.updatedAt = at;
        this.updatedBy = by;
    }

    /**
     * Rejects a change made on an outdated copy. The client sends the version it read (ETag) and
     * the change is refused when the record has been updated since.
     */
    public void checkVersion(int expectedVersion) {
        if (version == null || version != expectedVersion) {
            throw new VersionConflictException();
        }
    }

    public UUID getId() {
        return id;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public UUID getCreatedBy() {
        return createdBy;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public UUID getUpdatedBy() {
        return updatedBy;
    }

    public Integer getVersion() {
        return version;
    }

    @Override
    public boolean equals(Object other) {
        if (this == other) {
            return true;
        }
        return other instanceof BaseEntity entity && id.equals(entity.getId());
    }

    @Override
    public int hashCode() {
        return id.hashCode();
    }
}
