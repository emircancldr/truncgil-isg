package com.truncgil.isg.settings.application;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** System setting storage. Implemented with SQL in the infrastructure layer. */
public interface SettingStore {

    List<StoredSetting> findAll();

    Optional<StoredSetting> find(String key);

    /**
     * Stores a new value if the row still has the given version.
     *
     * @return false when someone else changed it first
     */
    boolean update(String key, int version, Object value, UUID updatedBy, Instant updatedAt);
}
