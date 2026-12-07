package com.ngo.platform.user.dto;

import com.ngo.platform.user.User;
import java.time.Instant;
import java.util.List;

public record UserDetailResponse(
        Long id,
        String email,
        String firstName,
        String lastName,
        String fullName,
        String phone,
        String designation,
        String status,
        boolean emailVerified,
        boolean forcePasswordChange,
        boolean twoFactorEnabled,
        Instant twoFactorConfirmedAt,
        boolean locked,
        Instant lockedUntil,
        int failedLoginAttempts,
        Instant lastLoginAt,
        Instant lastFailedLoginAt,
        Instant passwordChangedAt,
        Instant createdAt,
        Instant updatedAt,
        List<RoleRef> roles,
        List<String> permissions,
        long activeSessions) {

    public record RoleRef(Long id, String code, String name) {
    }

    public static UserDetailResponse from(User user, long activeSessions) {
        return new UserDetailResponse(user.getId(), user.getEmail(), user.getFirstName(), user.getLastName(),
                user.getFullName(), user.getPhone(), user.getDesignation(), user.getStatus().name(),
                user.isEmailVerified(), user.isForcePasswordChange(), user.isTwoFactorEnabled(),
                user.getTwoFactorConfirmedAt(), user.isLocked(), user.getLockedUntil(),
                user.getFailedLoginAttempts(), user.getLastLoginAt(), user.getLastFailedLoginAt(),
                user.getPasswordChangedAt(), user.getCreatedAt(), user.getUpdatedAt(),
                user.getRoles().stream()
                        .map(role -> new RoleRef(role.getId(), role.getCode(), role.getName()))
                        .toList(),
                user.permissionCodes().stream().toList(),
                activeSessions);
    }
}
