package com.ngo.platform.user.dto;

import com.ngo.platform.user.User;
import java.time.Instant;
import java.util.List;

/** List projection for the admin user table. Never contains password or 2FA secrets. */
public record UserSummaryResponse(
        Long id,
        String email,
        String fullName,
        String designation,
        String status,
        boolean emailVerified,
        boolean twoFactorEnabled,
        boolean locked,
        Instant lastLoginAt,
        Instant createdAt,
        List<String> roles) {

    public static UserSummaryResponse from(User user) {
        return new UserSummaryResponse(user.getId(), user.getEmail(), user.getFullName(),
                user.getDesignation(), user.getStatus().name(), user.isEmailVerified(),
                user.isTwoFactorEnabled(), user.isLocked(), user.getLastLoginAt(), user.getCreatedAt(),
                user.roleCodes().stream().toList());
    }
}
