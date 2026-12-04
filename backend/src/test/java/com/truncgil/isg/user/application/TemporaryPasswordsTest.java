package com.truncgil.isg.user.application;

import static org.assertj.core.api.Assertions.assertThatCode;

import com.truncgil.isg.shared.domain.PasswordPolicy;
import org.junit.jupiter.api.RepeatedTest;

class TemporaryPasswordsTest {

    @RepeatedTest(20)
    void generatedPasswordsFollowThePolicyAndMixCharacters() {
        String password = TemporaryPasswords.generate();

        assertThatCode(() -> PasswordPolicy.check(password)).doesNotThrowAnyException();
        org.assertj.core.api.Assertions.assertThat(password)
                .hasSize(12)
                .containsPattern("[A-Z]").containsPattern("[a-z]").containsPattern("[2-9]")
                .doesNotContainPattern("[0O1lI]");
    }
}
