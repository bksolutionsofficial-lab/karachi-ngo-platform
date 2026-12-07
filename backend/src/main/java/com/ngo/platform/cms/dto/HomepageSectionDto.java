package com.ngo.platform.cms.dto;

import com.ngo.platform.cms.HomepageSection;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record HomepageSectionDto(
        Long id,
        String sectionKey,
        @NotBlank @Pattern(regexp = "HERO|STATS|FEATURES|PROGRAMS|IMPACT_STORY|CAMPAIGNS|PROJECTS|NEWS|CTA|PARTNERS|TESTIMONIALS|RICH_TEXT")
        String sectionType,
        @Size(max = 200) String title,
        @Size(max = 300) String subtitle,
        String body,
        Long imageId,
        String imageUrl,
        @Size(max = 80) String ctaLabel,
        @Size(max = 300) String ctaUrl,
        @Size(max = 80) String secondaryCtaLabel,
        @Size(max = 300) String secondaryCtaUrl,
        Integer sortOrder,
        boolean enabled) {

    public static HomepageSectionDto from(HomepageSection section, String imageUrl) {
        return new HomepageSectionDto(section.getId(), section.getSectionKey(), section.getSectionType(),
                section.getTitle(), section.getSubtitle(), section.getBody(), section.getImageId(), imageUrl,
                section.getCtaLabel(), section.getCtaUrl(), section.getSecondaryCtaLabel(),
                section.getSecondaryCtaUrl(), section.getSortOrder(), section.isEnabled());
    }
}
