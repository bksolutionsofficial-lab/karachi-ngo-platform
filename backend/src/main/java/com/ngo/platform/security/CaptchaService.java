package com.ngo.platform.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ngo.platform.config.AppProperties;
import com.ngo.platform.exception.CaptchaVerificationException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * Server-side CAPTCHA verification.
 *
 * <p>The widget token arrives with the form and is verified against the provider API together
 * with the client IP. A frontend-only "success" callback is never trusted. In local development
 * the {@code NOOP} provider accepts an empty token so the app is runnable without keys; every
 * deployed environment must configure {@code TURNSTILE}.
 */
@Service
public class CaptchaService {

    private static final Logger log = LoggerFactory.getLogger(CaptchaService.class);

    private final AppProperties properties;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public CaptchaService(AppProperties properties, ObjectMapper objectMapper) {
        this.properties = properties;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(properties.security().captcha().timeoutSeconds()))
                .build();
    }

    public boolean isEnabled() {
        return properties.security().captcha().isTurnstile();
    }

    /**
     * @throws CaptchaVerificationException when verification fails or the provider is unreachable.
     */
    public void verify(String token, String remoteIp) {
        if (!isEnabled()) {
            log.debug("CAPTCHA provider is NOOP; skipping verification");
            return;
        }
        if (token == null || token.isBlank()) {
            throw new CaptchaVerificationException("CAPTCHA verification is required");
        }
        if (token.length() > 2048) {
            throw new CaptchaVerificationException("Invalid CAPTCHA response");
        }
        try {
            String body = "secret=" + enc(properties.security().captcha().turnstileSecret())
                    + "&response=" + enc(token)
                    + (remoteIp == null ? "" : "&remoteip=" + enc(remoteIp));
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(properties.security().captcha().verifyUrl()))
                    .timeout(Duration.ofSeconds(properties.security().captcha().timeoutSeconds()))
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                log.warn("CAPTCHA provider returned HTTP {}", response.statusCode());
                throw new CaptchaVerificationException("CAPTCHA verification is temporarily unavailable");
            }
            JsonNode json = objectMapper.readTree(response.body());
            if (!json.path("success").asBoolean(false)) {
                var codes = json.path("error-codes");
                log.info("CAPTCHA verification failed: {}", codes);
                throw new CaptchaVerificationException("CAPTCHA verification failed. Please try again.");
            }
        } catch (CaptchaVerificationException ex) {
            throw ex;
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new CaptchaVerificationException("CAPTCHA verification was interrupted");
        } catch (Exception ex) {
            log.error("CAPTCHA verification error", ex);
            throw new CaptchaVerificationException("CAPTCHA verification is temporarily unavailable");
        }
    }

    private static String enc(String value) {
        return URLEncoder.encode(value == null ? "" : value, StandardCharsets.UTF_8);
    }
}
