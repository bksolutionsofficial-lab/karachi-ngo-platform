package com.ngo.platform.audit.dto;

import com.ngo.platform.audit.AuditLog;
import java.time.Instant;

public record AuditEntryResponse(
        Long id,
        Long actorUserId,
        String actorEmail,
        String action,
        String module,
        String entityType,
        String entityId,
        String summary,
        String ipAddress,
        Instant createdAt) {

    public static AuditEntryResponse from(AuditLog log) {
        return new AuditEntryResponse(log.getId(), log.getActorUserId(), log.getActorEmail(), log.getAction(),
                log.getModule(), log.getEntityType(), log.getEntityId(), log.getSummary(), log.getIpAddress(),
                log.getCreatedAt());
    }
}
