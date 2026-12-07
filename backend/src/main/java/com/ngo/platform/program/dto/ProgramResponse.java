package com.ngo.platform.program.dto;

import com.ngo.platform.program.Program;
import java.time.Instant;

public record ProgramResponse(
        Long id,
        String slug,
        String title,
        String shortDescription,
        String descriptionHtml,
        String icon,
        Long coverImageId,
        String coverImageUrl,
        String status,
        boolean featured,
        int sortOrder,
        String seoTitle,
        String seoDescription,
        Instant publishedAt,
        Instant createdAt,
        Instant updatedAt) {

    public static ProgramResponse from(Program program, String coverUrl) {
        return new ProgramResponse(program.getId(), program.getSlug(), program.getTitle(),
                program.getShortDescription(), program.getDescriptionHtml(), program.getIcon(),
                program.getCoverImageId(), coverUrl, program.getStatus().name(), program.isFeatured(),
                program.getSortOrder(), program.getSeoTitle(), program.getSeoDescription(),
                program.getPublishedAt(), program.getCreatedAt(), program.getUpdatedAt());
    }
}
