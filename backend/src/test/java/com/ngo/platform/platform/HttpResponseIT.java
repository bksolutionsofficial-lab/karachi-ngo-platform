package com.ngo.platform.platform;

import static org.assertj.core.api.Assertions.assertThat;

import com.ngo.platform.PostgresIntegrationTestBase;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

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
 */
class HttpResponseIT extends PostgresIntegrationTestBase {

    @Autowired
    private TestRestTemplate http;

    @Test
    @DisplayName("the health endpoint answers 200, not a 500 from a filter")
    void healthIsServed() {
        ResponseEntity<String> response = http.getForEntity("/actuator/health", String.class);

        assertThat(response.getStatusCode())
                .as("every filter in the security chain runs on this request")
                .isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).contains("\"status\"");
    }

    @Test
    @DisplayName("the security headers are emitted without CR/LF")
    void securityHeadersAreValid() {
        ResponseEntity<String> response = http.getForEntity("/actuator/health", String.class);

        var csp = response.getHeaders().getFirst("Content-Security-Policy");
        assertThat(csp)
                .as("a folded YAML block keeps a trailing newline, which the firewall rejects")
                .isNotNull();
        assertThat(csp).doesNotContain("\n").doesNotContain("\r");
        assertThat(response.getHeaders().getFirst("X-Content-Type-Options")).isEqualTo("nosniff");
    }

    @Test
    @DisplayName("a public CMS endpoint returns JSON rather than an error page")
    void publicEndpointServesJson() {
        ResponseEntity<String> response =
                http.getForEntity("/api/v1/public/cms/homepage", String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getHeaders().getContentType()).isNotNull();
        assertThat(response.getBody()).startsWith("[");
    }
}
