package com.ngo.platform.auth;

import java.time.Instant;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LoginHistoryRepository extends JpaRepository<LoginHistory, Long> {

    Page<LoginHistory> findByUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);

    long countByEmailAttemptedIgnoreCaseAndSuccessFalseAndCreatedAtAfter(String email, Instant after);

    long countByUserIdAndSuccessFalseAndCreatedAtAfter(Long userId, Instant after);
}
