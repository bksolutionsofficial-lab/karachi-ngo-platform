package com.ngo.platform.security;

import com.ngo.platform.config.AppProperties;
import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

/**
 * The single security filter chain.
 *
 * <p>Design notes:
 * <ul>
 *   <li><b>Stateless.</b> No server-side HTTP session is created. Authentication is a short-lived
 *       Bearer access token verified by {@link JwtAuthenticationFilter}.</li>
 *   <li><b>CSRF.</b> Only cookie-authenticated endpoints are CSRF-sensitive. Two strategies are
 *       supported (see {@code app.security.csrf.mode}) and are configured in
 *       {@link #configureCsrf(HttpSecurity)}.</li>
 *   <li><b>Deny by default.</b> Every request must match an explicit rule; anything unmatched is
 *       refused. Granular permissions are enforced by {@code @PreAuthorize} on controllers, and
 *       the admin surface as a whole requires authentication here.</li>
 * </ul>
 */
@Configuration
@EnableMethodSecurity(prePostEnabled = true)
public class SecurityConfig {

    private final AppProperties properties;

    public SecurityConfig(AppProperties properties) {
        this.properties = properties;
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http,
                                           JwtAuthenticationFilter jwtAuthenticationFilter,
                                           RestAuthenticationEntryPoint entryPoint,
                                           RestAccessDeniedHandler accessDeniedHandler,
                                           CsrfCookieFilter csrfCookieFilter) throws Exception {
        http
            .cors(Customizer.withDefaults())
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                // "/actuator/health/**" does not match "/actuator/health": AntPathMatcher
                // requires at least one segment for "**", so the bare path fell through to
                // anyRequest().denyAll() and answered 403. The container HEALTHCHECK probes
                // exactly that bare path, so the image reported unhealthy while the
                // application was fine. Both forms are listed.
                .requestMatchers("/actuator/health", "/actuator/health/**",
                        "/actuator/info",
                        "/error").permitAll()
                .requestMatchers("/v3/api-docs", "/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html")
                    .hasAuthority("MANAGE_SECURITY_SETTINGS")
                .requestMatchers("/api/v1/auth/login", "/api/v1/auth/refresh", "/api/v1/auth/logout",
                        "/api/v1/auth/2fa/login-verify", "/api/v1/auth/password/forgot",
                        "/api/v1/auth/password/reset", "/api/v1/auth/invitation/accept",
                        "/api/v1/auth/email-verification/confirm").permitAll()
                .requestMatchers("/api/v1/public/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/v1/files/**").permitAll()
                .requestMatchers("/api/v1/auth/**").authenticated()
                .requestMatchers("/api/v1/admin/**").authenticated()
                .anyRequest().denyAll())
            .exceptionHandling(ex -> ex
                .authenticationEntryPoint(entryPoint)
                .accessDeniedHandler(accessDeniedHandler))
            .headers(headers -> {
                headers.contentTypeOptions(Customizer.withDefaults());
                headers.frameOptions(frame -> frame.deny());
                headers.referrerPolicy(referrer -> referrer
                        .policy(ReferrerPolicyHeaderWriter.ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN));
                headers.contentSecurityPolicy(csp -> csp
                        .policyDirectives(properties.security().headers().contentSecurityPolicy()));
                String hsts = properties.security().headers().hstsEnabled()
                        ? "max-age=31536000; includeSubDomains"
                        : "max-age=0";
                headers.addHeaderWriter(new org.springframework.security.web.header.writers.StaticHeadersWriter(
                        "Strict-Transport-Security", hsts));
                headers.addHeaderWriter(new org.springframework.security.web.header.writers.StaticHeadersWriter(
                        "X-Permitted-Cross-Domain-Policies", "none"));
                headers.addHeaderWriter(new org.springframework.security.web.header.writers.StaticHeadersWriter(
                        "Cross-Origin-Opener-Policy", "same-origin"));
                headers.addHeaderWriter(new org.springframework.security.web.header.writers.StaticHeadersWriter(
                        "Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()"));
            })
            .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class)
            .addFilterAfter(csrfCookieFilter, UsernamePasswordAuthenticationFilter.class)
            .httpBasic(AbstractHttpConfigurer::disable)
            .formLogin(AbstractHttpConfigurer::disable)
            .logout(AbstractHttpConfigurer::disable);

        configureCsrf(http);
        return http.build();
    }

    /**
     * Business endpoints authenticate exclusively via Authorization bearer tokens, never cookies.
     * Session-issuing and cookie-authenticated endpoints instead require a trusted Origin/Referer,
     * regardless of the configured deployment mode. No per-token in-memory CSRF map is needed.
     */
    private void configureCsrf(HttpSecurity http) throws Exception {
        http.csrf(AbstractHttpConfigurer::disable);
        http.addFilterBefore(originVerificationFilter(), UsernamePasswordAuthenticationFilter.class);
    }

    private OriginVerificationFilter originVerificationFilter() {
        return new OriginVerificationFilter(properties.security().cors().allowedOrigins());
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(properties.security().cors().allowedOrigins());
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type", "Accept", "X-XSRF-TOKEN",
                "X-Requested-With"));
        config.setExposedHeaders(List.of("Content-Disposition"));
        config.setAllowCredentials(true);
        config.setMaxAge(3600L);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration configuration)
            throws Exception {
        return configuration.getAuthenticationManager();
    }
}

