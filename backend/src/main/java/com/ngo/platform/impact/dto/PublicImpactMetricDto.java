package com.ngo.platform.impact.dto;

import com.ngo.platform.impact.ImpactMetric;

/**
 * What the public homepage receives.
 *
 * <p>Deliberately narrow: the key, the label, the number and its unit. No ids, no audit fields,
 * no draft state, and — importantly — no field the frontend could be tempted to render as a claim
 * that the backend has not vouched for. Only metrics where {@link ImpactMetric#isPubliclyVisible()}
 * is true are ever mapped into this type.
 */
public record PublicImpactMetricDto(String key, String label, long value, String unit) {

    public static PublicImpactMetricDto from(ImpactMetric metric) {
        return new PublicImpactMetricDto(
                metric.getMetricKey(), metric.getLabel(), metric.getValue(), metric.getUnit());
    }
}
