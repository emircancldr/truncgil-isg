package com.truncgil.isg.shared.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

class ETagsTest {

    @Test
    void readsStrongAndWeakETags() {
        assertThat(ETags.of(3)).isEqualTo("\"3\"");
        assertThat(ETags.version("\"3\"")).isEqualTo(3);
        assertThat(ETags.version("W/\"7\"")).isEqualTo(7);
    }

    @Test
    void missingHeaderIsPreconditionRequiredAndGarbageIsBadRequest() {
        assertThatThrownBy(() -> ETags.version(null))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode().value())
                .isEqualTo(428);
        assertThatThrownBy(() -> ETags.version("\"abc\""))
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode().value())
                .isEqualTo(400);
    }
}
