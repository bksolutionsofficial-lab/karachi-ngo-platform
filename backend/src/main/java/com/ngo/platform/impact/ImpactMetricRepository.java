package com.ngo.platform.impact;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ImpactMetricRepository extends JpaRepository<ImpactMetric, Long> {

    /** Every metric an editor has published with a recorded source, in display order. */
    List<ImpactMetric> findByPublishedTrueAndDeletedAtIsNullAndSourceIsNotNullOrderBySortOrderAscIdAsc();

    List<ImpactMetric> findByDeletedAtIsNullOrderBySortOrderAscIdAsc();

    Optional<ImpactMetric> findByIdAndDeletedAtIsNull(Long id);

    Optional<ImpactMetric> findByMetricKeyAndDeletedAtIsNull(String metricKey);

    boolean existsByMetricKeyAndDeletedAtIsNull(String metricKey);

    boolean existsByMetricKeyAndDeletedAtIsNullAndIdNot(String metricKey, Long id);
}
