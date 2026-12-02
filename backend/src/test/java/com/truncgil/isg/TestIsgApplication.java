package com.truncgil.isg;

import org.springframework.boot.SpringApplication;

/** Runs the API against a throw-away PostGIS container: {@code ./gradlew bootTestRun}. */
public class TestIsgApplication {

    public static void main(String[] args) {
        SpringApplication.from(IsgApplication::main).with(TestcontainersConfiguration.class).run(args);
    }
}
