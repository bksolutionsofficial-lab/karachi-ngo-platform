package com.ngo.platform.cms.dto;

import com.ngo.platform.cms.CmsPage;
import java.time.Instant;

public record PageResponseDto(
        Long id,
        String slug,
        String title,
        String subtitle,
        String excerpt,
        String contentHtml,
        String pageType,
        String template,
        String heroImageUrl,
        Long heroImageId,
        String status,
        String seoTitle,
        String seoDescription,
        String ogImageUrl,
        Long ogImageId,
        boolean noIndex,
        boolean showInNavigation,
        int sortOrder,
        Instant publishedAt,
        Instant scheduledPublishAt,
        Instant createdAt,
        Instant updatedAt) {

    public static PageResponseDto from(CmsPage page, String heroUrl, String ogUrl) {
        return new PageResponseDto(page.getId(), page.getSlug(), page.getTitle(), page.getSubtitle(),
                page.getExcerpt(), page.getContentHtml(), page.getPageType().name(), page.getTemplate(),
                heroUrl, page.getHeroImageId(), page.getStatus().name(), page.getSeoTitle(),
                page.getSeoDescription(), ogUrl, page.getOgImageId(), page.isNoIndex(), page.isShowInNavigation(),
                page.getSortOrder(), page.getPublishedAt(), page.getScheduledPublishAt(),
                page.getCreatedAt(), page.getUpdatedAt());
    }
}

