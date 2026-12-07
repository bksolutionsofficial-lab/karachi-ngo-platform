package com.ngo.platform.news.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public record NewsArticleRequest(
        @NotBlank @Size(max = 250) String title,
        Long categoryId,
        @Size(max = 500) String excerpt,
        String contentHtml,
        Long coverImageId,
        @Size(max = 120) String authorName,
        boolean featured,
        @Size(max = 300) String tags,
        @Size(max = 200) String seoTitle,
        @Size(max = 320) String seoDescription,
        Instant scheduledPublishAt) {
}
