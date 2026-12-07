package com.ngo.platform.cms.dto;

import java.time.Instant;

/** Public projection: published fields only, sanitised HTML. */
public record PublicPageDto(
        String slug,
        String title,
        String subtitle,
        String excerpt,
        String contentHtml,
        String pageType,
        String heroImageUrl,
        String seoTitle,
        String seoDescription,
        String ogImageUrl,
        boolean noIndex,
        Instant publishedAt,
        Instant updatedAt) {
}
