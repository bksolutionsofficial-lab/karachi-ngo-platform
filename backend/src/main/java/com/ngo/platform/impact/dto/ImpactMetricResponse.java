package com.ngo.platform.impact.dto;

import com.ngo.platform.impact.ImpactMetric;
import java.time.Instant;
import java.time.LocalDate;

/** Admin view of a metric: everything the editor entered, including its provenance. */
public record ImpactMetricResponse(
        Long id,
        String metricKey,
        String label,
        long value,
        String unit,
        String description,
        String source,
        LocalDate verifiedOn,
        int sortOrder,
        boolean published,
        boolean publiclyVisible,
        Instant createdAt,
        Instant updatedAt) {

    public static ImpactMetricResponse from(ImpactMetric metric) {
        return new ImpactMetricResponse(
                metric.getId(),
                metric.getMetricKey(),
                metric.getLabel(),
                metric.getValue(),
                metric.getUnit(),
                metric.getDescription(),
                metric.getSource(),
                metric.getVerifiedOn(),
                metric.getSortOrder(),
                metric.isPublished(),
                metric.isPubliclyVisible(),
                metric.getCreatedAt(),
                metric.getUpdatedAt());
    }
}
