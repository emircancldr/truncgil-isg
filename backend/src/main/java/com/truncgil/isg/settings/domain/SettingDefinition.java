package com.truncgil.isg.settings.domain;

import com.truncgil.isg.shared.domain.BusinessRuleException;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;

/**
 * The settings the application knows, with their value rules. Defaults are seeded by
 * {@code R__seed_settings.sql}; a key that is not listed here cannot be read or changed.
 */
public enum SettingDefinition {

    COMPANY_NAME("company.name", Kind.TEXT, "Firma adı; boş bırakılabilir", 0, 100),
    PUSH_ENABLED("notification.push.enabled", Kind.BOOLEAN,
            "Push bildirimleri (iOS ve Android)", 0, 0),
    EMAIL_ENABLED("notification.email.enabled", Kind.BOOLEAN,
            "E-posta bildirimleri; SMTP sunucusu tanımlı olmalıdır", 0, 0),
    AI_MODE("ai.mode", Kind.CHOICE, "Yapay zekâ modu", 0, 0, "OFF"),
    RETENTION_DAYS("privacy.retention-days", Kind.INTEGER,
            "Kişisel verilerin anonimleştirilmeden önce saklandığı gün sayısı", 30, 3650);

    /** Value type of a setting. */
    public enum Kind { BOOLEAN, INTEGER, TEXT, CHOICE }

    private final String key;
    private final Kind kind;
    private final String description;
    private final int min;
    private final int max;
    private final List<String> options;

    /**
     * @param min smallest number, or shortest text
     * @param max largest number, or longest text
     * @param options the values of a choice
     */
    SettingDefinition(String key, Kind kind, String description, int min, int max,
            String... options) {
        this.key = key;
        this.kind = kind;
        this.description = description;
        this.min = min;
        this.max = max;
        this.options = List.of(options);
    }

    public static Optional<SettingDefinition> byKey(String key) {
        return Arrays.stream(values()).filter(d -> d.key.equals(key)).findFirst();
    }

    /**
     * Checks a value sent by a client and returns it in its stored form.
     *
     * @throws BusinessRuleException with code {@code INVALID_SETTING_VALUE}
     */
    public Object validate(Object value) {
        return switch (kind) {
            case BOOLEAN -> {
                if (!(value instanceof Boolean flag)) {
                    throw invalid("must be true or false");
                }
                yield flag;
            }
            case INTEGER -> {
                if (!(value instanceof Integer number) || number < min || number > max) {
                    throw invalid("must be a whole number between " + min + " and " + max);
                }
                yield number;
            }
            case TEXT -> {
                if (!(value instanceof String text) || text.strip().length() < min
                        || text.strip().length() > max) {
                    throw invalid("must be a text of " + min + " to " + max + " characters");
                }
                yield text.strip();
            }
            case CHOICE -> {
                if (!(value instanceof String choice) || !options.contains(choice)) {
                    throw invalid("must be one of " + String.join(", ", options));
                }
                yield choice;
            }
        };
    }

    private BusinessRuleException invalid(String rule) {
        return new BusinessRuleException("INVALID_SETTING_VALUE", key + " " + rule + ".");
    }

    public String key() {
        return key;
    }

    public Kind kind() {
        return kind;
    }

    public String description() {
        return description;
    }

    /** The values of a choice; empty for the other kinds. */
    public List<String> options() {
        return options;
    }
}
