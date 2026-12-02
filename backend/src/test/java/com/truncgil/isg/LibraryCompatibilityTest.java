package com.truncgil.isg;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.truncgil.isg.shared.domain.UuidV7;
import com.truncgil.isg.testsupport.IntegrationTest;
import jakarta.persistence.EntityManager;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.GeometryFactory;
import org.locationtech.jts.geom.Point;
import org.locationtech.jts.geom.PrecisionModel;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.modulith.core.ApplicationModules;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * MK-13: proves that Java 25 and Spring Boot 4 work together with PostGIS (Testcontainers),
 * Flyway, Hibernate Spatial, Spring Modulith and springdoc in one end-to-end run.
 */
@IntegrationTest
class LibraryCompatibilityTest {

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private TransactionTemplate tx;

    @Autowired
    private MockMvc mvc;

    @Test
    void flywayInstallsExtensions() {
        List<String> extensions = entityManager
                .createNativeQuery("SELECT extname::text FROM pg_extension", String.class)
                .getResultList();
        assertThat(extensions).contains("postgis", "ltree", "pg_trgm");
    }

    @Test
    void hibernateSpatialWritesAndReadsPoint() {
        GeometryFactory geometry = new GeometryFactory(new PrecisionModel(), 4326);
        Point point = geometry.createPoint(new Coordinate(29.0, 41.0));
        UUID id = UuidV7.generate();

        tx.executeWithoutResult(s -> entityManager.persist(new SpatialProbe(id, point)));
        SpatialProbe loaded = tx.execute(s -> entityManager.find(SpatialProbe.class, id));

        assertThat(loaded.getPosition().getX()).isEqualTo(29.0);
        assertThat(loaded.getPosition().getY()).isEqualTo(41.0);
        assertThat(loaded.getPosition().getSRID()).isEqualTo(4326);
    }

    @Test
    void modulithVerifiesModuleBoundaries() {
        ApplicationModules.of(IsgApplication.class).verify();
    }

    @Test
    void springdocServesOpenApiContract() throws Exception {
        mvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.openapi").exists())
                .andExpect(jsonPath("$.info.title").value("Trunçgil İSG API"));
    }

    @Test
    void healthIsUpAndOtherActuatorEndpointsAreClosed() throws Exception {
        mvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));
        mvc.perform(get("/actuator/env")).andExpect(status().isUnauthorized());
    }
}
