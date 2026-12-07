package com.ngo.platform.security;

import static org.assertj.core.api.Assertions.assertThat;

import com.ngo.platform.config.AppProperties;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

/**
 * The access token is the only thing between a request and the authorisation layer, so these tests
 * pin the two properties that matter: a token round-trips its claims, and anything tampered with,
 * expired or signed by another key yields {@code null} — never an exception and never a
 * partially-trusted principal.
 */
class JwtServiceTest {

    /** 32+ bytes of base64; the service also accepts a raw string of sufficient length. */
    private static final String SECRET =
            "dGVzdC1zZWNyZXQtdGhhdC1pcy1sb25nLWVub3VnaC1mb3ItaHMyNTY=";
    private static final String OTHER_SECRET =
            "YW5vdGhlci1zZWNyZXQtdGhhdC1pcy1sb25nLWVub3VnaC1mb3ItaHMyNTY=";

    static AppProperties properties(String jwtSecret, long ttlSeconds) {
        return new AppProperties(
                "Karachi NGO Platform",
                "http://localhost:4200",
                "http://localhost:8080",
                new AppProperties.Security(
                        new AppProperties.Jwt(jwtSecret, ttlSeconds, "ngo-platform-test"),
                        new AppProperties.Refresh(1209600, "ngo_refresh", "", false, "Strict",
                                "XSRF-TOKEN", "X-XSRF-TOKEN"),
                        new AppProperties.Cors(List.of("http://localhost:4200")),
                        new AppProperties.Csrf("COOKIE"),
                        new AppProperties.Captcha("NOOP", "",
                                "https://challenges.cloudflare.com/turnstile/v0/siteverify", 5),
                        new AppProperties.RateLimit(true, 10, 10, "ngo_refresh"),
                        new AppProperties.Headers(false, "")),
                new AppProperties.Storage("LOCAL", "./storage/uploads", "", 10_485_760L,
                        new AppProperties.S3("", "", "", "", "")),
                new AppProperties.Seed("admin@example.org", "", "Platform", "Administrator"),
                new AppProperties.Mail("no-reply@example.org", false));
    }

    private static JwtService service(String secret, long ttl) {
        return new JwtService(properties(secret, ttl));
    }

    /** Same key and TTL, different issuer — used to prove the issuer check is enforced. */
    private static JwtService service(String secret, long ttl, String issuer) {
        AppProperties base = properties(secret, ttl);
        var security = base.security();
        return new JwtService(new AppProperties(
                base.name(), base.baseUrl(), base.apiUrl(),
                new AppProperties.Security(
                        new AppProperties.Jwt(secret, ttl, issuer),
                        security.refresh(), security.cors(), security.csrf(),
                        security.captcha(), security.rateLimit(), security.headers()),
                base.storage(), base.seed(), base.mail()));
    }

    private static String issue(JwtService jwt, Long userId) {
        return jwt.issue(userId, "staff@ngo.org", "Amina Khan", UUID.randomUUID(),
                List.of("EDITOR"), List.of("VIEW_PROGRAMS", "EDIT_PROGRAMS")).token();
    }

    @Test
    @DisplayName("issued tokens round-trip every claim")
    void roundTrip() {
        JwtService jwt = service(SECRET, 900);
        UUID sessionId = UUID.randomUUID();

        var issued = jwt.issue(42L, "staff@ngo.org", "Amina Khan", sessionId,
                List.of("EDITOR"), List.of("VIEW_PROGRAMS", "EDIT_PROGRAMS"));
        var parsed = jwt.parse(issued.token());

        assertThat(parsed).isNotNull();
        assertThat(parsed.userId()).isEqualTo(42L);
        assertThat(parsed.email()).isEqualTo("staff@ngo.org");
        assertThat(parsed.displayName()).isEqualTo("Amina Khan");
        assertThat(parsed.sessionId()).isEqualTo(sessionId);
        assertThat(parsed.roles()).containsExactly("EDITOR");
        assertThat(parsed.permissions()).containsExactly("VIEW_PROGRAMS", "EDIT_PROGRAMS");
        assertThat(issued.expiresAt()).isAfter(Instant.now().plusSeconds(800));
    }

    @Nested
    @DisplayName("rejection")
    class Rejection {

        @Test
        @DisplayName("a token signed with a different key is rejected")
        void wrongKey() {
            String token = issue(service(SECRET, 900), 1L);
            assertThat(service(OTHER_SECRET, 900).parse(token)).isNull();
        }

        @Test
        @DisplayName("a mutated payload fails signature verification")
        void tamperedPaypload() {
            JwtService jwt = service(SECRET, 900);
            String[] parts = issue(jwt, 1L).split("\\.");
            char[] payload = parts[1].toCharArray();
            payload[5] = payload[5] == 'A' ? 'B' : 'A';
            String tampered = parts[0] + '.' + new String(payload) + '.' + parts[2];
            assertThat(jwt.parse(tampered)).isNull();
        }

        @Test
        @DisplayName("expired tokens are rejected")
        void expired() {
            JwtService jwt = service(SECRET, 0);
            assertThat(jwt.parse(issue(jwt, 1L))).isNull();
        }

        @Test
        @DisplayName("malformed input is rejected without throwing")
        void malformed() {
            JwtService jwt = service(SECRET, 900);
            assertThat(jwt.parse("not-a-token")).isNull();
            assertThat(jwt.parse("")).isNull();
            assertThat(jwt.parse("a.b.c")).isNull();
            assertThat(jwt.parse(null)).isNull();
        }

        @Test
        @DisplayName("a token from a different issuer is rejected")
        void wrongIssuer() {
            JwtService ours = service(SECRET, 900);
            JwtService theirs = service(SECRET, 900, "someone-else");
            assertThat(ours.parse(issue(theirs, 1L))).isNull();
        }
    }

    @Test
    @DisplayName("a blank secret falls back to an ephemeral key rather than failing to start")
    void blankSecretIsDevelopmentSafe() {
        JwtService jwt = service("", 900);
        // Round-trip still works within the same instance; the point is that construction succeeded
        // and did not produce a predictable signing key.
        assertThat(jwt.parse(issue(jwt, 7L))).isNotNull();
    }
}
