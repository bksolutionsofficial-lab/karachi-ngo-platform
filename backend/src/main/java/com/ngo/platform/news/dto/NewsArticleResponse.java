package com.ngo.platform.news.dto;

import com.ngo.platform.news.NewsArticle;
import java.time.Instant;

public record NewsArticleResponse(
        Long id,
        String slug,
        String title,
        Long categoryId,
        String categoryName,
        String excerpt,
        String contentHtml,
        Long coverImageId,
        String coverImageUrl,
        String authorName,
        String status,
        boolean featured,
        String tags,
        String seoTitle,
        String seoDescription,
        Instant publishedAt,
        Instant scheduledPublishAt,
        long viewCount,
        Instant createdAt,
        Instant updatedAt) {

    public static NewsArticleResponse from(NewsArticle article, String coverUrl, String categoryName) {
        return new NewsArticleResponse(article.getId(), article.getSlug(), article.getTitle(),
                article.getCategoryId(), categoryName, article.getExcerpt(), article.getContentHtml(),
                article.getCoverImageId(), coverUrl, article.getAuthorName(), article.getStatus().name(),
                article.isFeatured(), article.getTags(), article.getSeoTitle(), article.getSeoDescription(),
                article.getPublishedAt(), article.getScheduledPublishAt(), article.getViewCount(),
                article.getCreatedAt(), article.getUpdatedAt());
    }
}
