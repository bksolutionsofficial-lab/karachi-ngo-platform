package com.ngo.platform.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.net.URI;
import java.util.List;
import org.springframework.http.MediaType;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Rejects state-changing requests whose {@code Origin} (or, if absent, {@code Referer}) is not in
 * the configured allowlist. Applied to cookie-authenticated endpoints when the double-submit
 * strategy is not usable (cross-site SPA deployment), and harmless elsewhere.
 */
public class OriginVerificationFilter extends OncePerRequestFilter {

    private final List<String> allowedOrigins;

    public OriginVerificationFilter(List<String> allowedOrigins) {
        this.allowedOrigins = allowedOrigins;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String method = request.getMethod();
        if ("GET".equals(method) || "HEAD".equals(method) || "OPTIONS".equals(method)) {
            return true;
        }
        String path = request.getRequestURI();
        return !java.util.Set.of("/api/v1/auth/refresh", "/api/v1/auth/logout",
                "/api/v1/auth/login", "/api/v1/auth/2fa/login-verify").contains(path);
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String origin = request.getHeader("Origin");
        if (origin == null || origin.isBlank()) {
            String referer = request.getHeader("Referer");
            if (referer != null) {
                try {
                    URI uri = URI.create(referer);
                    origin = uri.getScheme() + "://" + uri.getAuthority();
                } catch (IllegalArgumentException ignored) {
                    origin = null;
                }
            }
        }
        if (origin == null || allowedOrigins.stream().noneMatch(origin::equalsIgnoreCase)) {
            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.getWriter().write("{\"status\":403,\"error\":\"CSRF_FAILED\","
                    + "\"message\":\"Request origin is not allowed\"}");
            return;
        }
        filterChain.doFilter(request, response);
    }
}

