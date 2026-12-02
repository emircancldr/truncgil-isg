package com.truncgil.isg;

import org.junit.jupiter.api.Test;
import org.springframework.modulith.core.ApplicationModules;

/** Module boundary check that runs without Docker for fast feedback. */
class ModularityTest {

    @Test
    void modulesRespectTheirBoundaries() {
        ApplicationModules.of(IsgApplication.class).verify();
    }
}
