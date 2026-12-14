package com.truncgil.isg.settings.application;

import java.time.Instant;
import java.util.UUID;

/** A system_setting row; the value is a Boolean, an Integer or a String. */
public record StoredSetting(String key, Object value, UUID updatedBy, Instant updatedAt,
        int version) {
}
