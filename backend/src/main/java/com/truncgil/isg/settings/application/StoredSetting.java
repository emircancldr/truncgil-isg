package com.truncgil.isg.settings.application;

import java.time.Instant;
import java.util.UUID;

/** A system_setting row; the value is a Boolean or an Integer. */
public record StoredSetting(String key, Object value, UUID updatedBy, Instant updatedAt,
        int version) {
}
