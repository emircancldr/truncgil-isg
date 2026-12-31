package com.truncgil.isg.settings.application;

import com.truncgil.isg.settings.domain.SettingDefinition;
import java.time.Instant;
import java.util.UUID;

/** A setting with its rule and current value. */
public record SettingView(String key, String description, SettingDefinition.Kind kind,
        Object value, UUID updatedBy, Instant updatedAt, int version) {

    static SettingView of(SettingDefinition definition, StoredSetting stored) {
        return new SettingView(definition.key(), definition.description(), definition.kind(),
                stored.value(), stored.updatedBy(), stored.updatedAt(), stored.version());
    }
}
