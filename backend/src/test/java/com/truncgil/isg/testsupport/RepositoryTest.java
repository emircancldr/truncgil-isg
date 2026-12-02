package com.truncgil.isg.testsupport;

import com.truncgil.isg.TestcontainersConfiguration;
import com.truncgil.isg.shared.infrastructure.security.SecurityCurrentAuditor;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * JPA slice on a PostGIS container with all Flyway migrations applied. Each test rolls back.
 * Skipped when Docker is not available.
 */
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import({TestcontainersConfiguration.class, SecurityCurrentAuditor.class})
@ActiveProfiles("test")
@Testcontainers(disabledWithoutDocker = true)
public @interface RepositoryTest {
}
