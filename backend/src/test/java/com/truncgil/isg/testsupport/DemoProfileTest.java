package com.truncgil.isg.testsupport;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import org.springframework.boot.micrometer.metrics.test.autoconfigure.AutoConfigureMetrics;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;

/**
 * Like {@link IntegrationTest}, with the demo profile and Prometheus metrics switched on. The
 * context gets its own database container, so the demo plant never mixes with other tests;
 * every class with this annotation shares that one context.
 */
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@IntegrationTest
@ActiveProfiles({"test", "demo"})
@AutoConfigureMetrics
@TestPropertySource(properties = {
    "isg.demo.password=" + DemoProfileTest.PASSWORD,
    "isg.bootstrap.admin.password=" + DemoProfileTest.PASSWORD,
    "isg.metrics.token=" + DemoProfileTest.METRICS_TOKEN
})
public @interface DemoProfileTest {

    String PASSWORD = "Demo-Sifre-2026";
    String METRICS_TOKEN = "test-metrics-token-0123456789abcdef";
}
