package com.truncgil.isg.shared.infrastructure.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;

/**
 * The Prometheus endpoint is scraped with a static bearer token ({@code METRICS_TOKEN}), not a
 * user's access token. Without a token the endpoint always answers 401.
 */
@Configuration(proxyBeanMethods = false)
class MetricsSecurityConfig {

    static final String PATH = "/actuator/prometheus";

    /** Stateless and cookie-free like the API, so CSRF protection is not needed. */
    @Bean
    @Order(Ordered.HIGHEST_PRECEDENCE)
    @SuppressWarnings("java:S4502")
    SecurityFilterChain metricsSecurity(HttpSecurity http,
            @Value("${isg.metrics.token:}") String token) throws Exception {
        http.securityMatcher(PATH)
                .csrf(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .addFilterBefore(new MetricsTokenFilter(token), AuthorizationFilter.class)
                .authorizeHttpRequests(auth -> auth.anyRequest()
                        .hasAuthority(MetricsTokenFilter.AUTHORITY))
                .exceptionHandling(e -> e.authenticationEntryPoint(
                        new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)));
        return http.build();
    }
}
