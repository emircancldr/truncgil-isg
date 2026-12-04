package com.truncgil.isg;

import com.truncgil.isg.testsupport.StorageTestConfiguration;
import org.springframework.boot.SpringApplication;

/**
 * Runs the API against throw-away PostGIS and SeaweedFS containers: {@code ./gradlew bootTestRun}.
 * The test profile is added because the test classpath holds test-only entities and migrations.
 */
public class TestIsgApplication {

    public static void main(String[] args) {
        SpringApplication.from(IsgApplication::main).with(TestcontainersConfiguration.class, StorageTestConfiguration.class)
                .withAdditionalProfiles("test")
                .run(args);
    }
}
