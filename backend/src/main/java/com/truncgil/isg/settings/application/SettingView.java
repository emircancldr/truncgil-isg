package com.truncgil.isg.settings.application;

import com.truncgil.isg.settings.domain.SettingDefinition;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * A setting with its rule and current value.
 *
 * @param options the values a choice can take; empty for the other kinds
 */
public record SettingView(String key, String description, SettingDefinition.Kind kind,
        List<String> options, Object value, UUID updatedBy, Instant updatedAt, int version) {

    static SettingView of(SettingDefinition definition, StoredSetting stored) {
        return new SettingView(definition.key(), definition.description(), definition.kind(),
                definition.options(), stored.value(), stored.updatedBy(), stored.updatedAt(), stored.version());
    }
}
