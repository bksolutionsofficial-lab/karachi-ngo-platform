package com.ngo.platform.security;

import static org.assertj.core.api.Assertions.assertThat;

import com.ngo.platform.config.AppProperties;
import java.time.Duration;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class RateLimiterTest {

    private RateLimiter limiter(boolean enabled) {
        AppProperties properties = new AppProperties(
                "test", "http://localhost:4200", "http://localhost:8080",
                new AppProperties.Security(
                        new AppProperties.Jwt("", 900, "test"),
                        new AppProperties.Refresh(1209600, "ngo_refresh", "", false, "Strict", "XSRF-TOKEN", "X-XSRF-TOKEN"),
                        new AppProperties.Cors(List.of("http://localhost:4200")),
                        new AppProperties.Csrf("COOKIE"),
                        new AppProperties.Captcha("NOOP", "", "", 5),
                        new AppProperties.RateLimit(enabled, 3, 5, "ngo_refresh"),
                        new AppProperties.Headers(false, "")),
                new AppProperties.Storage("LOCAL", "./storage", "", 1024L,
                        new AppProperties.S3("", "", "", "", "")),
                new AppProperties.Seed("", "", "", ""),
                new AppProperties.Mail("", false));
        return new RateLimiter(properties);
    }

    @Test
    @DisplayName("allows exactly the configured number of attempts, then blocks")
    void fixedWindowBudget() {
        RateLimiter limiter = limiter(true);
        Duration minute = Duration.ofMinutes(1);

        assertThat(limiter.tryAcquire("login", "203.0.113.7", 3, minute)).isTrue();
        assertThat(limiter.tryAcquire("login", "203.0.113.7", 3, minute)).isTrue();
        assertThat(limiter.tryAcquire("login", "203.0.113.7", 3, minute)).isTrue();
        assertThat(limiter.tryAcquire("login", "203.0.113.7", 3, minute)).isFalse();
    }

    @Test
    @DisplayName("one client's budget does not affect another client")
    void budgetsAreIsolatedPerClient() {
        RateLimiter limiter = limiter(true);
        Duration minute = Duration.ofMinutes(1);

        for (int i = 0; i < 3; i++) {
            limiter.tryAcquire("login", "198.51.100.1", 3, minute);
        }
        assertThat(limiter.tryAcquire("login", "198.51.100.1", 3, minute)).isFalse();
        assertThat(limiter.tryAcquire("login", "198.51.100.2", 3, minute)).isTrue();
    }

    @Test
    @DisplayName("scopes are independent: exhausting login does not exhaust public forms")
    void scopesAreIsolated() {
        RateLimiter limiter = limiter(true);
        Duration minute = Duration.ofMinutes(1);

        for (int i = 0; i < 3; i++) {
            limiter.tryAcquire("login", "192.0.2.5", 3, minute);
        }
        assertThat(limiter.tryAcquire("login", "192.0.2.5", 3, minute)).isFalse();
        assertThat(limiter.tryAcquire("public-form", "192.0.2.5", 3, minute)).isTrue();
    }

    @Test
    @DisplayName("a small window expires so the client recovers")
    void windowResets() throws InterruptedException {
        RateLimiter limiter = limiter(true);
        Duration tiny = Duration.ofMillis(60);

        assertThat(limiter.tryAcquire("login", "192.0.2.9", 1, tiny)).isTrue();
        assertThat(limiter.tryAcquire("login", "192.0.2.9", 1, tiny)).isFalse();
        Thread.sleep(120);
        assertThat(limiter.tryAcquire("login", "192.0.2.9", 1, tiny)).isTrue();
    }

    @Test
    @DisplayName("disabling the limiter (local development) allows every request")
    void disabledAllowsEverything() {
        RateLimiter limiter = limiter(false);
        Duration minute = Duration.ofMinutes(1);
        for (int i = 0; i < 50; i++) {
            assertThat(limiter.tryAcquire("login", "192.0.2.9", 1, minute)).isTrue();
        }
    }
}
