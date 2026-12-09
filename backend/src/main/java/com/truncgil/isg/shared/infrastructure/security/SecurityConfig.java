package com.truncgil.isg.shared.infrastructure.security;

import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.web.BearerTokenResolver;
import org.springframework.security.oauth2.server.resource.web.DefaultBearerTokenResolver;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

/**
 * Stateless API security. Access tokens are RS256 JWTs issued by the identity module, which also
 * provides the {@code JwtDecoder}. Login, refresh, logout, the key set, health, info and the
 * OpenAPI contract are public; everything else requires a valid access token. Endpoints check
 * permissions with {@code @PreAuthorize("hasAuthority('admin.users')")}.
 */
@Configuration(proxyBeanMethods = false)
@EnableMethodSecurity
class SecurityConfig {

    /** Endpoints that work with a refresh token or credentials instead of an access token. */
    private static final String[] TOKEN_ENDPOINTS = {
        "/api/v1/auth/login", "/api/v1/auth/refresh", "/api/v1/auth/logout"
    };

    /**
     * The admin area is closed to users without any admin permission before the request body is
     * read; each endpoint then checks its own permission with {@code @PreAuthorize}.
     */
    private static final String[] ADMIN_PERMISSIONS = {
        "admin.users", "admin.roles", "admin.organization", "admin.settings", "audit.read"
    };

    private static final String[] PUBLIC_PATHS = {
        "/.well-known/jwks.json", "/actuator/health/**", "/actuator/info", "/v3/api-docs/**",
        "/v3/api-docs.yaml", "/swagger-ui/**", "/swagger-ui.html"
    };

    /**
     * CSRF protection is disabled on purpose: the API is stateless, never uses session cookies and
     * authenticates with a bearer token in the Authorization header, which browsers do not attach
     * to cross-site requests automatically.
     */
    @Bean
    @SuppressWarnings("java:S4502")
    SecurityFilterChain apiSecurity(HttpSecurity http) throws Exception {
        http.csrf(AbstractHttpConfigurer::disable)
                .cors(Customizer.withDefaults())
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(TOKEN_ENDPOINTS).permitAll()
                        .requestMatchers(PUBLIC_PATHS).permitAll()
                        .requestMatchers("/api/v1/admin/**").hasAnyAuthority(ADMIN_PERMISSIONS)
                        .anyRequest().authenticated())
                .oauth2ResourceServer(rs -> rs
                        .bearerTokenResolver(bearerTokenResolver())
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter())))
                .exceptionHandling(e -> e
                        .authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED))
                        .accessDeniedHandler(new ProblemAccessDeniedHandler()));
        return http.build();
    }

    /**
     * Ignores the Authorization header on the token endpoints, so a client that still sends its
     * expired access token can refresh or log out instead of being rejected with 401.
     */
    private static BearerTokenResolver bearerTokenResolver() {
        DefaultBearerTokenResolver delegate = new DefaultBearerTokenResolver();
        List<String> tokenEndpoints = List.of(TOKEN_ENDPOINTS);
        return (HttpServletRequest request) -> tokenEndpoints.contains(request.getRequestURI())
                ? null
                : delegate.resolve(request);
    }

    private static JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(new JwtAuthoritiesConverter());
        return converter;
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource(
            @Value("${isg.cors.allowed-origins}") List<String> allowedOrigins) {
        CorsConfiguration cors = new CorsConfiguration();
        cors.setAllowedOrigins(allowedOrigins);
        cors.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        cors.setAllowedHeaders(List.of("*"));
        cors.setExposedHeaders(
                List.of("X-Trace-Id", "ETag", "Retry-After", "Content-Disposition"));
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", cors);
        return source;
    }
}
