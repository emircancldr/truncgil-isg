package com.truncgil.isg.testsupport;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.test.context.DynamicPropertyRegistrar;

/** Object storage for tests that run the whole application. */
@TestConfiguration(proxyBeanMethods = false)
public class StorageTestConfiguration {

    @Bean
    SeaweedContainer seaweedContainer() {
        return new SeaweedContainer();
    }

    @Bean
    DynamicPropertyRegistrar storageProperties(SeaweedContainer seaweed) {
        return registry -> {
            registry.add("isg.storage.endpoint", seaweed::endpoint);
            registry.add("isg.storage.access-key", () -> SeaweedContainer.ACCESS_KEY);
            registry.add("isg.storage.secret-key", () -> SeaweedContainer.SECRET_KEY);
            registry.add("isg.storage.bucket", () -> "isg-test");
        };
    }
}
