package com.ngo.platform.campaign;

import com.ngo.platform.common.enums.PublishStatus;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface CampaignRepository extends JpaRepository<Campaign, Long>, JpaSpecificationExecutor<Campaign> {

    Optional<Campaign> findBySlugAndDeletedAtIsNull(String slug);

    Optional<Campaign> findByIdAndDeletedAtIsNull(Long id);

    boolean existsBySlugAndDeletedAtIsNull(String slug);

    List<Campaign> findTop6ByPublishStatusAndDeletedAtIsNullOrderByCreatedAtDesc(PublishStatus status);

    long countByDeletedAtIsNull();

    long countByPublishStatusAndDeletedAtIsNull(PublishStatus status);
}
