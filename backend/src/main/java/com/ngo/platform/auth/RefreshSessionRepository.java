package com.ngo.platform.auth;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RefreshSessionRepository extends JpaRepository<RefreshSession, UUID> {

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    Optional<RefreshSession> findByTokenHash(String tokenHash);

    @Modifying
    @Query("update RefreshSession s set s.revokedAt = :now, s.revokedReason = :reason " +
           "where s.userId = :userId and s.id <> :sessionId and s.revokedAt is null")
    int revokeOthersForUser(@Param("userId") Long userId, @Param("sessionId") UUID sessionId,
                            @Param("reason") String reason, @Param("now") Instant now);

    List<RefreshSession> findByUserIdAndRevokedAtIsNullAndExpiresAtAfterOrderByCreatedAtDesc(
            Long userId, Instant now);

    long countByUserIdAndRevokedAtIsNullAndExpiresAtAfter(Long userId, Instant now);

    @Modifying
    @Query("update RefreshSession s set s.revokedAt = :now, s.revokedReason = :reason "
            + "where s.familyId = :familyId and s.revokedAt is null")
    int revokeFamily(@Param("familyId") UUID familyId, @Param("reason") String reason,
                     @Param("now") Instant now);

    @Modifying
    @Query("update RefreshSession s set s.revokedAt = :now, s.revokedReason = :reason "
            + "where s.userId = :userId and s.revokedAt is null")
    int revokeAllForUser(@Param("userId") Long userId, @Param("reason") String reason,
                         @Param("now") Instant now);

    @Modifying
    @Query("delete from RefreshSession s where s.expiresAt < :cutoff")
    int deleteExpiredBefore(@Param("cutoff") Instant cutoff);
}

