package com.truncgil.isg.settings;

/**
 * Runtime switches other modules read, for example whether push or e-mail notifications go out.
 * Administrators change them under {@code /admin/settings}.
 */
public interface SystemSettings {

    String PUSH_ENABLED = "notification.push.enabled";
    String EMAIL_ENABLED = "notification.email.enabled";

    /** The value of a boolean setting; false when the key is unknown. */
    boolean isEnabled(String key);
}
