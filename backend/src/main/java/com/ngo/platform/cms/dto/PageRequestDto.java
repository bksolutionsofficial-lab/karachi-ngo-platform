package com.ngo.platform.cms.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public record PageRequestDto(
        @NotBlank @Size(max = 200) String title,
        @Size(max = 300) String subtitle,
        @Size(max = 500) String excerpt,
        String contentHtml,
        @Pattern(regexp = "STANDARD|LEGAL|SYSTEM") String pageType,
        @Size(max = 40) String template,
        Long heroImageId,
        @Size(max = 200) String seoTitle,
        @Size(max = 320) String seoDescription,
        Long ogImageId,
        boolean noIndex,
        boolean showInNavigation,
        Integer sortOrder,
        /** Optional future publication time; the scheduler publishes when it elapses. */
        Instant scheduledPublishAt) {
}
