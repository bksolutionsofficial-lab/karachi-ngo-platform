package com.ngo.platform.project;

import com.ngo.platform.common.enums.PublishStatus;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface ProjectRepository extends JpaRepository<Project, Long>, JpaSpecificationExecutor<Project> {

    Optional<Project> findBySlugAndDeletedAtIsNull(String slug);
    Optional<Project> findByIdAndDeletedAtIsNull(Long id);
    boolean existsBySlugAndDeletedAtIsNull(String slug);
    List<Project> findTop6ByPublishStatusAndDeletedAtIsNullOrderByCreatedAtDesc(PublishStatus status);
    long countByDeletedAtIsNull();
    long countByPublishStatusAndDeletedAtIsNull(PublishStatus status);
}
