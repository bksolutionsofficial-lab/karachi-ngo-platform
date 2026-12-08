package com.ngo.platform.impact.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/**
 * An impact metric, for both the admin screen and the public homepage.
 *
 * <p>{@code source} is intentionally part of the request: an editor cannot publish a number
 * without saying where it came from. The public DTO ({@link PublicImpactMetricDto}) omits the
 * audit fields and is only produced for metrics that passed {@code isPubliclyVisible()}.
 */
public record ImpactMetricRequest(
        @NotBlank @Size(max = 60)
        @Pattern(regexp = "[a-z][a-z0-9_-]*",
                message = "use lower-case letters, digits, hyphen or underscore")
        String metricKey,

        @NotBlank @Size(max = 120) String label,

        @NotNull @Min(0) Long value,

        @Size(max = 40) String unit,

        @Size(max = 320) String description,

        @Size(max = 240) String source,

        LocalDate verifiedOn,

        Integer sortOrder,

        boolean published) {
}
