package com.ngo.platform.project.dto;

import com.ngo.platform.project.ProjectCategory;

public record ProjectCategoryResponse(Long id, String slug, String name) {
    public static ProjectCategoryResponse from(ProjectCategory category) {
        return new ProjectCategoryResponse(category.getId(), category.getSlug(), category.getName());
    }
}
