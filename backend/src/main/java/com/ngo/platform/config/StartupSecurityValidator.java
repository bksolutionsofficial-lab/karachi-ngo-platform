package com.ngo.platform.config;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

/**
 * Fails fast when a deployed profile runs with development defaults.
 *
 * <p>Local development is allowed to generate an ephemeral key so the project is easy to run,
 * but staging and production must supply real secrets. This prevents the classic
 * "shipped the default shared secret" incident.
 */
@Component
public class StartupSecurityValidator implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(StartupSecurityValidator.class);

    private final AppProperties properties;
    private final Environment environment;

    public StartupSecurityValidator(AppProperties properties, Environment environment) {
        this.properties = properties;
        this.environment = environment;
    }

    @Override
    public void run(ApplicationArguments args) {
        boolean deployedProfile = isDeployedProfile();
        String secret = properties.security().jwt().secret();

        if (secret == null || secret.isBlank()) {
            if (deployedProfile) {
                throw new IllegalStateException(
                        "JWT_SECRET must be provided when running the staging or production profile");
            }
            log.warn("JWT_SECRET is not set. Generating an ephemeral development key; "
                    + "all sessions will be invalidated on restart.");
            return;
        }

        byte[] decoded;
        try {
            decoded = Base64.getDecoder().decode(secret);
        } catch (IllegalArgumentException ex) {
            decoded = secret.getBytes(StandardCharsets.UTF_8);
        }
        if (decoded.length < 32) {
            throw new IllegalStateException("JWT_SECRET must decode to at least 256 bits (32 bytes)");
        }

        if (deployedProfile) {
            if (!properties.security().captcha().isTurnstile()) {
                log.warn("CAPTCHA provider is not Turnstile; configure verified CAPTCHA before public launch.");
            }
            if (properties.security().captcha().isTurnstile()
                    && (properties.security().captcha().turnstileSecret() == null
                    || properties.security().captcha().turnstileSecret().isBlank())) {
                throw new IllegalStateException(
                        "TURNSTILE_SECRET_KEY is required when CAPTCHA_PROVIDER=TURNSTILE");
            }
            if (properties.security().cors().allowedOrigins().stream()
                    .anyMatch(origin -> origin.contains("*"))) {
                throw new IllegalStateException("CORS_ALLOWED_ORIGINS must not contain wildcards");
            }
            if (!properties.security().refresh().cookieSecure()) {
                log.warn("REFRESH_COOKIE_SECURE is false in a deployed profile. "
                        + "Refresh cookies will not be marked Secure — enable TLS and set it to true.");
            }
        }
    }

    private boolean isDeployedProfile() {
        for (String profile : environment.getActiveProfiles()) {
            if ("staging".equals(profile) || "prod".equals(profile)) {
                return true;
            }
        }
        return false;
    }
}

