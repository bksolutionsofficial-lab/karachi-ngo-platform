package com.ngo.platform.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ngo.platform.audit.AuditService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Applies rate limits to abuse-prone endpoints before they reach controllers:
 * <ul>
 *   <li>{@code /api/v1/auth/**} — per-minute budget to blunt credential stuffing,</li>
 *   <li>{@code POST /api/v1/public/**} — hourly budget for public forms.</li>
 * </ul>
 * Returns 429 with a {@code Retry-After} header.
 */
@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private final RateLimiter rateLimiter;
    private final ObjectMapper objectMapper;

    public RateLimitFilter(RateLimiter rateLimiter, ObjectMapper objectMapper) {
        this.rateLimiter = rateLimiter;
        this.objectMapper = objectMapper;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String path = request.getRequestURI();
        String ip = AuditService.clientIp(request);
        boolean allowed = true;

        if (path.startsWith("/api/v1/auth/")) {
            allowed = rateLimiter.tryAcquire("auth-global", "all", 600, Duration.ofMinutes(1))
                    && rateLimiter.tryAcquire("auth", ip, rateLimiter.authLimitPerMinute(), Duration.ofMinutes(1));
        } else if (path.startsWith("/api/v1/public/") && "POST".equalsIgnoreCase(request.getMethod())) {
            allowed = rateLimiter.tryAcquire("public-global", "all", 1200, Duration.ofHours(1))
                    && rateLimiter.tryAcquire("public", ip, rateLimiter.publicFormLimitPerHour(), Duration.ofHours(1));
        }

        if (!allowed) {
            response.setStatus(429);
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.setHeader("Retry-After", path.startsWith("/api/v1/auth/") ? "60" : "3600");
            objectMapper.writeValue(response.getOutputStream(), Map.of(
                    "timestamp", Instant.now().toString(),
                    "status", 429,
                    "error", "RATE_LIMITED",
                    "message", "Too many requests. Please wait before trying again.",
                    "path", path));
            return;
        }
        filterChain.doFilter(request, response);
    }
}

