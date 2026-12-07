package com.ngo.platform.config;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Strongly typed application configuration bound from {@code app.*}.
 * Every property has a safe default so the application cannot start with an
 * implicit insecure value in a deployed environment (validation happens in
 * {@link StartupSecurityValidator}).
 */
@ConfigurationProperties(prefix = "app")
public record AppProperties(
        String name,
        String baseUrl,
        String apiUrl,
        Security security,
        Storage storage,
        Seed seed,
        Mail mail) {

    public record Security(
            Jwt jwt,
            Refresh refresh,
            Cors cors,
            Csrf csrf,
            Captcha captcha,
            RateLimit rateLimit,
            Headers headers) {
    }

    /**
     * CSRF strategy for cookie-authenticated endpoints (refresh, logout).
     *
     * <ul>
     *   <li>{@code COOKIE} — double-submit cookie (Spring Security). Requires the SPA and API to
     *       share a site so the SPA can read the XSRF cookie. Recommended for production.</li>
     *   <li>{@code ORIGIN} — strict Origin/Referer allowlist verification. Used when the SPA is
     *       served from a different site than the API (e.g. Cloudflare Pages + hosted API), where
     *       a readable shared cookie is not possible.</li>
     * </ul>
     * Origin verification is always applied as defence in depth, in both modes.
     */
    public record Csrf(String mode) {
        public boolean isCookieMode() {
            return !"ORIGIN".equalsIgnoreCase(mode);
        }
    }

    public record Jwt(String secret, long accessTokenTtlSeconds, String issuer) {
    }

    public record Refresh(
            long ttlSeconds,
            String cookieName,
            String cookieDomain,
            boolean cookieSecure,
            String cookieSameSite,
            String csrfCookieName,
            String csrfHeaderName) {
    }

    public record Cors(List<String> allowedOrigins) {
    }

    public record Captcha(String provider, String turnstileSecret, String verifyUrl, int timeoutSeconds) {
        public boolean isTurnstile() {
            return "TURNSTILE".equalsIgnoreCase(provider);
        }
    }

    public record RateLimit(boolean enabled, int authPerMinute, int publicFormsPerHour, String refreshCookieName) {
    }

    public record Headers(boolean hstsEnabled, String contentSecurityPolicy) {
    }

    public record Storage(
            String provider,
            String localRoot,
            String publicBaseUrl,
            long maxUploadBytes,
            S3 s3) {
    }

    public record S3(String bucket, String region, String endpoint, String accessKey, String secretKey) {
    }

    public record Seed(
            String bootstrapAdminEmail,
            String bootstrapAdminPassword,
            String bootstrapAdminFirstName,
            String bootstrapAdminLastName) {
    }

    public record Mail(String from, boolean enabled) {
    }
}
