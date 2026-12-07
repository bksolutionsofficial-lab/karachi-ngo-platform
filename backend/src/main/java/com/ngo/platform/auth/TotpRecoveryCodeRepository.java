package com.ngo.platform.auth;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TotpRecoveryCodeRepository extends JpaRepository<TotpRecoveryCode, Long> {

    List<TotpRecoveryCode> findByUserIdAndUsedAtIsNull(Long userId);

    @Modifying
    @Query("delete from TotpRecoveryCode c where c.userId = :userId")
    void deleteByUserId(@Param("userId") Long userId);
}
