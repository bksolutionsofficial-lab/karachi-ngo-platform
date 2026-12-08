package com.ngo.platform.cms;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface HomepageSectionRepository extends JpaRepository<HomepageSection, Long> {

    List<HomepageSection> findAllByOrderBySortOrderAsc();

    List<HomepageSection> findByEnabledTrueOrderBySortOrderAsc();

    Optional<HomepageSection> findBySectionKey(String sectionKey);

    /**
     * All rows of one type, in the order a visitor should see them.
     *
     * <p>Used for the hero slideshow: every enabled HERO row is a slide, and the order on the
     * page is the order an editor set.
     */
    List<HomepageSection> findBySectionTypeOrderBySortOrderAsc(String sectionType);

    List<HomepageSection> findBySectionTypeAndEnabledTrueOrderBySortOrderAsc(String sectionType);
}
