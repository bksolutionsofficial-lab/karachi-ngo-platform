package com.ngo.platform.auth.dto;

import java.time.Instant;
import java.util.List;

public record LoginResponse(
        String status,
        String accessToken,
        Instant expiresAt,
        String tokenType,
        String challengeToken,
        String message,
        AuthUser user) {

    public static final String STATUS_AUTHENTICATED = "AUTHENTICATED";
    public static final String STATUS_TWO_FACTOR_REQUIRED = "TWO_FACTOR_REQUIRED";

    public static LoginResponse twoFactorRequired(String challengeToken, String message) {
        return new LoginResponse(STATUS_TWO_FACTOR_REQUIRED, null, null, null, challengeToken, message, null);
    }

    public static LoginResponse authenticated(String accessToken, Instant expiresAt, AuthUser user) {
        return new LoginResponse(STATUS_AUTHENTICATED, accessToken, expiresAt, "Bearer", null, null, user);
    }

    public record AuthUser(
            Long id,
            String email,
            String firstName,
            String lastName,
            String designation,
            String avatarUrl,
            List<String> roles,
            List<String> permissions,
            boolean twoFactorEnabled,
            boolean twoFactorRequired,
            boolean forcePasswordChange,
            Instant lastLoginAt) {
    }
}
