package com.truncgil.isg.shared.domain;

import java.util.Optional;
import java.util.UUID;

/**
 * Port that tells who performs the current change. Empty for system operations.
 */
public interface CurrentAuditor {

    Optional<UUID> currentUserId();
}
