package com.ngo.platform.report;

import com.ngo.platform.common.enums.PublishStatus;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface TransparencyReportRepository extends JpaRepository<TransparencyReport, Long>,
        JpaSpecificationExecutor<TransparencyReport> {

    Optional<TransparencyReport> findByIdAndDeletedAtIsNull(Long id);
    List<TransparencyReport> findAllByDeletedAtIsNullOrderByPeriodYearDescCreatedAtDesc();
    long countByDeletedAtIsNull();
    long countByStatusAndDeletedAtIsNull(PublishStatus status);
}
