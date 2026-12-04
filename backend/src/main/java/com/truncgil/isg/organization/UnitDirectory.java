package com.truncgil.isg.organization;

import java.util.Optional;
import java.util.UUID;

/** Unit lookups offered to other modules, for example to validate unit memberships. */
public interface UnitDirectory {

    Optional<UnitRef> findById(UUID id);

    Optional<UnitRef> findByCode(String code);
}
