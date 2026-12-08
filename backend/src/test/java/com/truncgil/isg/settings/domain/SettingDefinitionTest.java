package com.truncgil.isg.settings.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.truncgil.isg.shared.domain.BusinessRuleException;
import org.junit.jupiter.api.Test;

class SettingDefinitionTest {

    @Test
    void findsKnownKeysOnly() {
        assertThat(SettingDefinition.byKey("notification.email.enabled"))
                .contains(SettingDefinition.EMAIL_ENABLED);
        assertThat(SettingDefinition.byKey("unknown")).isEmpty();
    }

    @Test
    void booleanSettingsTakeTrueOrFalse() {
        assertThat(SettingDefinition.PUSH_ENABLED.validate(false)).isEqualTo(false);
        assertThatThrownBy(() -> SettingDefinition.PUSH_ENABLED.validate("true"))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("true or false");
        assertThatThrownBy(() -> SettingDefinition.PUSH_ENABLED.validate(1))
                .isInstanceOf(BusinessRuleException.class);
    }

    @Test
    void retentionStaysWithinItsRange() {
        assertThat(SettingDefinition.RETENTION_DAYS.validate(30)).isEqualTo(30);
        assertThat(SettingDefinition.RETENTION_DAYS.validate(3650)).isEqualTo(3650);
        assertThatThrownBy(() -> SettingDefinition.RETENTION_DAYS.validate(29))
                .isInstanceOf(BusinessRuleException.class);
        assertThatThrownBy(() -> SettingDefinition.RETENTION_DAYS.validate(3651))
                .isInstanceOf(BusinessRuleException.class);
        assertThatThrownBy(() -> SettingDefinition.RETENTION_DAYS.validate(30.5))
                .isInstanceOf(BusinessRuleException.class)
                .extracting("code").isEqualTo("INVALID_SETTING_VALUE");
    }
}
