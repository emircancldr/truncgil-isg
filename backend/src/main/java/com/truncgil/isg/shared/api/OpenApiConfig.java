package com.truncgil.isg.shared.api;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * General information of the OpenAPI contract served at {@code /v3/api-docs}.
 */
@Configuration(proxyBeanMethods = false)
class OpenApiConfig {

    @Bean
    OpenAPI isgOpenApi() {
        return new OpenAPI().info(new Info()
                .title("Trunçgil İSG API")
                .description("Hazard reporting, work order and tracking platform")
                .version("v1"));
    }
}
