package com.truncgil.isg.identity.domain;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

/** Persistence port for {@link RefreshToken}. Implemented in the infrastructure layer. */
public interface RefreshTokenRepository {

    <S extends RefreshToken> S save(S entity);

    /** Finds a token by hash with a row lock, so one token cannot be refreshed twice at once. */
    Optional<RefreshToken> findByTokenHash(String tokenHash);

    /** Revokes every token of the family that is still active. */
    int revokeFamily(UUID familyId, Instant now);

    /** Revokes every active token of the user, ending all sessions. */
    int revokeAllOfUser(UUID userId, Instant now);

    int deleteExpiredBefore(Instant cutoff);
}
