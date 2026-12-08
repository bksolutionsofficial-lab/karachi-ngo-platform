package com.ngo.platform.platform;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * Proves the application can actually answer an HTTP request.
 *
 * <p>A context that starts is not an application that serves. Every filter in the security chain
 * runs per request, and each one can fail in a way no unit test and no {@code validate} check can
 * see. The specific bug this catches: the Content-Security-Policy was written as a YAML folded
 * block, which keeps a trailing newline. Spring Security's firewall rejects header values
 * containing CR or LF, so the header writer threw on the way out and <em>every</em> response —
 * health checks, public pages, the SPA's first API call — came back as a 500 whitelabel page while
 * startup had been clean and the whole suite green.
 *
 * <p>Deliberately does not extend {@code PostgresIntegrationTestBase}. Spring caches contexts by
 * their configuration, and that base is also used by schema tests that need no servlet container.
 * Sharing the cached context leaves {@code @LocalServerPort} uninjected — port 0 — so every request
 * times out without ever reaching the application. Declaring the full configuration here gives this
 * class its own context with a real server on a real port.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@Testcontainers
class HttpResponseIT {

    @Container
    @SuppressWarnings("resource")
    static final PostgreSQLContainer<?> POSTGRES =
            new PostgreSQLContainer<>("postgres:16-alpine")
                    .withDatabaseName("ngo_platform_test")
                    .withUsername("ngo_test")
                    .withPassword("ngo_test")
                    .withReuse(true);

    @DynamicPropertySource
    static void datasource(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
    }

    @LocalServerPort
    private int port;

    private final HttpClient client = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    private HttpResponse<String> get(String path) throws Exception {
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create("http://127.0.0.1:" + port + path))
                .timeout(Duration.ofSeconds(15))
                .GET()
                .build();
        return client.send(request, HttpResponse.BodyHandlers.ofString());
    }

    @Test
    @DisplayName("the health endpoint is reachable and answers, not a 403 or a 500")
    void healthIsServed() throws Exception {
        HttpResponse<String> response = get("/actuator/health");

        // 200 rather than 403: the bare path must be permitted, and "/actuator/health/**"
        // alone does not match it. 200 rather than 500: no filter may throw while writing
        // headers. The reported status may legitimately be DOWN in this environment -- the
        // mail indicator probes an SMTP host that does not exist here -- so the assertion is
        // that the endpoint answered with a status document, not that it said UP. Whether the
        // database works is what SchemaValidationIT and EntityPersistenceIT prove.
        assertThat(response.statusCode())
                .as("every filter in the security chain runs on this request; body was: %s",
                        response.body())
                .isEqualTo(200);
        assertThat(response.body()).contains("\"status\"");
    }

    @Test
    @DisplayName("the security headers are emitted without CR/LF")
    void securityHeadersAreValid() throws Exception {
        HttpResponse<String> response = get("/actuator/health");

        var csp = response.headers().firstValue("Content-Security-Policy").orElse(null);
        assertThat(csp)
                .as("a folded YAML block keeps a trailing newline, which the firewall rejects")
                .isNotNull();
        assertThat(csp).doesNotContain("\n").doesNotContain("\r");
        assertThat(response.headers().firstValue("X-Content-Type-Options"))
                .contains("nosniff");
    }

    @Test
    @DisplayName("a public CMS endpoint returns JSON rather than an error page")
    void publicEndpointServesJson() throws Exception {
        HttpResponse<String> response = get("/api/v1/public/cms/homepage");

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.headers().firstValue("Content-Type").orElse(""))
                .contains("application/json");
        assertThat(response.body()).startsWith("[");
    }
}
