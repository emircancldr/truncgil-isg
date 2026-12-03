package com.truncgil.isg;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class IsgApplication {

    public static void main(String[] args) {
        SpringApplication.run(IsgApplication.class, args);
    }
}
