package com.truncgil.isg.settings.application;

import com.truncgil.isg.settings.SystemSettings;
import com.truncgil.isg.settings.domain.SettingDefinition;
import com.truncgil.isg.shared.application.AuditTrail;
import com.truncgil.isg.shared.application.CurrentUserProvider;
import com.truncgil.isg.shared.domain.NotFoundException;
import com.truncgil.isg.shared.domain.VersionConflictException;
import java.time.Clock;
import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * System settings: administrators read and change them, other modules read their switches.
 * Every change is written to the audit log with the old and the new value.
 */
@Service
@Transactional
public class SettingsService implements SystemSettings {

    static final String AUDIT_ENTITY = "SYSTEM_SETTING";

    private final SettingStore store;
    private final AuditTrail audit;
    private final CurrentUserProvider currentUser;
    private final Clock clock;

    SettingsService(SettingStore store, AuditTrail audit, CurrentUserProvider currentUser,
            Clock clock) {
        this.store = store;
        this.audit = audit;
        this.currentUser = currentUser;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<SettingView> list() {
        return store.findAll().stream()
                .flatMap(s -> SettingDefinition.byKey(s.key())
                        .map(d -> SettingView.of(d, s)).stream())
                .toList();
    }

    @Transactional(readOnly = true)
    public SettingView get(String key) {
        SettingDefinition definition = definition(key);
        return SettingView.of(definition, stored(key));
    }

    /** Changes a setting; 409 when the version is stale, 422 when the value breaks the rule. */
    public SettingView update(String key, int version, Object value) {
        SettingDefinition definition = definition(key);
        SettingView before = SettingView.of(definition, stored(key));
        if (before.version() != version) {
            throw new VersionConflictException();
        }
        Object normalized = definition.validate(value);
        if (!store.update(key, version, normalized, currentUser.require().id(), clock.instant())) {
            throw new VersionConflictException();
        }
        SettingView after = SettingView.of(definition, stored(key));
        audit.changed("SETTING_CHANGED", AUDIT_ENTITY, key, before, after);
        return after;
    }

    @Override
    @Transactional(readOnly = true)
    public boolean isEnabled(String key) {
        return store.find(key).map(s -> Boolean.TRUE.equals(s.value())).orElse(false);
    }

    private static SettingDefinition definition(String key) {
        return SettingDefinition.byKey(key)
                .orElseThrow(() -> new NotFoundException("Setting", key));
    }

    private StoredSetting stored(String key) {
        Optional<StoredSetting> stored = store.find(key);
        return stored.orElseThrow(() -> new NotFoundException("Setting", key));
    }
}
