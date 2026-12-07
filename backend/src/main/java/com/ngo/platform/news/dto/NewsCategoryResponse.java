package com.ngo.platform.news.dto;

import com.ngo.platform.news.NewsCategory;

public record NewsCategoryResponse(Long id, String slug, String name) {
    public static NewsCategoryResponse from(NewsCategory category) {
        return new NewsCategoryResponse(category.getId(), category.getSlug(), category.getName());
    }
}
