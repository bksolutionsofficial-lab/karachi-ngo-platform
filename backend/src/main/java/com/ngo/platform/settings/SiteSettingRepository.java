package com.ngo.platform.settings;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SiteSettingRepository extends JpaRepository<SiteSetting, Long> {

    Optional<SiteSetting> findBySettingKey(String settingKey);

    List<SiteSetting> findAllByOrderBySettingGroupAscSortOrderAsc();

    List<SiteSetting> findByPublicValueTrueOrderBySettingGroupAscSortOrderAsc();
}
