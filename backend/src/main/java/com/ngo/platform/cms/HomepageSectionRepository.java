package com.ngo.platform.cms;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface HomepageSectionRepository extends JpaRepository<HomepageSection, Long> {

    List<HomepageSection> findAllByOrderBySortOrderAsc();

    List<HomepageSection> findByEnabledTrueOrderBySortOrderAsc();

    Optional<HomepageSection> findBySectionKey(String sectionKey);
}
