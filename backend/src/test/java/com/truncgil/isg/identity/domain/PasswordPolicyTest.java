package com.truncgil.isg.identity.domain;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.truncgil.isg.shared.domain.BusinessRuleException;
import org.junit.jupiter.api.Test;

class PasswordPolicyTest {

    @Test
    void acceptsTenCharactersAndSeventyTwoBytes() {
        assertThatCode(() -> PasswordPolicy.check("abcdefghij")).doesNotThrowAnyException();
        assertThatCode(() -> PasswordPolicy.check("a".repeat(72))).doesNotThrowAnyException();
    }

    @Test
    void rejectsShortOrBlankPasswords() {
        assertThatThrownBy(() -> PasswordPolicy.check("abcdefghi"))
                .isInstanceOf(BusinessRuleException.class)
                .extracting("code").isEqualTo("PASSWORD_TOO_SHORT");
        assertThatThrownBy(() -> PasswordPolicy.check("           "))
                .extracting("code").isEqualTo("PASSWORD_TOO_SHORT");
    }

    @Test
    void countsBytesForTheUpperLimit() {
        // 37 Turkish letters take 74 bytes in UTF-8, more than BCrypt reads.
        assertThatThrownBy(() -> PasswordPolicy.check("ş".repeat(37)))
                .extracting("code").isEqualTo("PASSWORD_TOO_LONG");
    }
}
