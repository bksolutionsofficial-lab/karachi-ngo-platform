package com.ngo.platform.auth.dto;

import com.ngo.platform.auth.RefreshSession;
import java.time.Instant;
import java.util.UUID;

public record SessionResponse(
        UUID id,
        String userAgent,
        String ipAddress,
        Instant createdAt,
        Instant lastUsedAt,
        Instant expiresAt,
        boolean current) {

    public static SessionResponse from(RefreshSession session, UUID currentSessionId) {
        return new SessionResponse(
                session.getId(),
                session.getUserAgent(),
                session.getIpAddress(),
                session.getCreatedAt(),
                session.getLastUsedAt(),
                session.getExpiresAt(),
                currentSessionId != null && currentSessionId.equals(session.getId()));
    }
}
