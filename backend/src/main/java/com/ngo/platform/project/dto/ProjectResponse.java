package com.ngo.platform.project.dto;

import com.ngo.platform.project.Project;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public record ProjectResponse(
        Long id,
        String slug,
        String title,
        Long categoryId,
        String categoryName,
        Long programId,
        String shortDescription,
        String descriptionHtml,
        Long coverImageId,
        String coverImageUrl,
        String location,
        String status,
        String publishStatus,
        LocalDate startDate,
        LocalDate endDate,
        BigDecimal budgetAmount,
        BigDecimal spentAmount,
        Integer beneficiaryCount,
        boolean featured,
        String seoTitle,
        String seoDescription,
        Instant publishedAt,
        Instant createdAt,
        Instant updatedAt) {

    public static ProjectResponse from(Project project, String coverUrl, String categoryName) {
        return new ProjectResponse(project.getId(), project.getSlug(), project.getTitle(),
                project.getCategoryId(), categoryName, project.getProgramId(), project.getShortDescription(),
                project.getDescriptionHtml(), project.getCoverImageId(), coverUrl, project.getLocation(),
                project.getStatus().name(), project.getPublishStatus().name(), project.getStartDate(),
                project.getEndDate(), project.getBudgetAmount(), project.getSpentAmount(),
                project.getBeneficiaryCount(), project.isFeatured(), project.getSeoTitle(),
                project.getSeoDescription(), project.getPublishedAt(), project.getCreatedAt(),
                project.getUpdatedAt());
    }
}
