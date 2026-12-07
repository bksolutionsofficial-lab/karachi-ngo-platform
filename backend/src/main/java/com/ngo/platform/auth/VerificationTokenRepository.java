package com.ngo.platform.auth;

import java.time.Instant;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface VerificationTokenRepository extends JpaRepository<VerificationToken, Long> {

    Optional<VerificationToken> findByTokenHashAndTokenType(String tokenHash, VerificationToken.Type type);

    @Modifying
    @Query("delete from VerificationToken t where t.userId = :userId and t.tokenType = :type")
    void deleteByUserIdAndType(@Param("userId") Long userId, @Param("type") VerificationToken.Type type);

    @Modifying
    @Query("delete from VerificationToken t where t.expiresAt < :cutoff")
    int deleteExpiredBefore(@Param("cutoff") Instant cutoff);
}
