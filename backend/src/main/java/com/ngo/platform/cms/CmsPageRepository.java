package com.ngo.platform.cms;

import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface CmsPageRepository extends JpaRepository<CmsPage, Long>, JpaSpecificationExecutor<CmsPage> {

    Optional<CmsPage> findBySlugAndDeletedAtIsNull(String slug);

    Optional<CmsPage> findByIdAndDeletedAtIsNull(Long id);

    boolean existsBySlugAndDeletedAtIsNull(String slug);

    Page<CmsPage> findByDeletedAtIsNullOrderBySortOrderAscTitleAsc(Pageable pageable);
}
