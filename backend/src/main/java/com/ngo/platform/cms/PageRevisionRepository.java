package com.ngo.platform.cms;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PageRevisionRepository extends JpaRepository<PageRevision, Long> {

    List<PageRevision> findTop20ByPageIdOrderByCreatedAtDesc(Long pageId);
}
