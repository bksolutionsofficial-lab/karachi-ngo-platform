package com.ngo.platform.program;

import com.ngo.platform.common.enums.PublishStatus;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface ProgramRepository extends JpaRepository<Program, Long>, JpaSpecificationExecutor<Program> {

    Optional<Program> findBySlugAndDeletedAtIsNull(String slug);
    Optional<Program> findByIdAndDeletedAtIsNull(Long id);
    boolean existsBySlugAndDeletedAtIsNull(String slug);
    List<Program> findTop6ByStatusAndDeletedAtIsNullOrderBySortOrderAsc(PublishStatus status);
    long countByDeletedAtIsNull();
    List<Program> findAllByDeletedAtIsNullOrderBySortOrderAsc();
}
