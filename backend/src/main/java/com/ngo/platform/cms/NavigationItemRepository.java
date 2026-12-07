package com.ngo.platform.cms;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NavigationItemRepository extends JpaRepository<NavigationItem, Long> {

    List<NavigationItem> findByLocationAndVisibleTrueOrderBySortOrderAsc(String location);

    List<NavigationItem> findByLocationOrderBySortOrderAsc(String location);
}
