package com.truncgil.isg.identity.domain;

import com.truncgil.isg.shared.domain.BusinessRuleException;
import java.nio.charset.StandardCharsets;

/**
 * Password rules: at least 10 characters, at most 72 bytes in UTF-8 because BCrypt ignores
 * anything after that.
 */
public final class PasswordPolicy {

    public static final int MIN_LENGTH = 10;
    public static final int MAX_BYTES = 72;

    private PasswordPolicy() {
    }

    public static void check(String password) {
        if (password == null || password.isBlank()
                || password.codePointCount(0, password.length()) < MIN_LENGTH) {
            throw new BusinessRuleException("PASSWORD_TOO_SHORT",
                    "The password must have at least " + MIN_LENGTH + " characters.");
        }
        if (password.getBytes(StandardCharsets.UTF_8).length > MAX_BYTES) {
            throw new BusinessRuleException("PASSWORD_TOO_LONG",
                    "The password must not be longer than " + MAX_BYTES + " bytes.");
        }
    }
}
