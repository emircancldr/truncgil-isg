package com.truncgil.isg.settings.application;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

/** Keeps the one company logo. Implemented with SQL in the infrastructure layer. */
public interface CompanyLogoStore {

    Optional<byte[]> find();

    /** When the current logo was uploaded; empty without a logo. */
    Optional<Instant> uploadedAt();

    /** Adds the logo or replaces the one that is there. */
    void save(byte[] png, UUID updatedBy, Instant at);

    void delete();
}
