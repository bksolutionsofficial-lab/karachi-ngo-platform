package com.ngo.platform.campaign.dto;

import com.ngo.platform.campaign.Campaign;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;

public record CampaignResponse(
        Long id,
        String slug,
        String title,
        String shortDescription,
        String descriptionHtml,
        Long coverImageId,
        String coverImageUrl,
        BigDecimal goalAmount,
        BigDecimal raisedAmount,
        BigDecimal progressPercent,
        String currency,
        LocalDate startDate,
        LocalDate endDate,
        String status,
        boolean featured,
        String seoTitle,
        String seoDescription,
        Instant publishedAt,
        Instant createdAt,
        Instant updatedAt) {

    public static CampaignResponse from(Campaign campaign, String coverUrl, BigDecimal raised) {
        BigDecimal goal = campaign.getGoalAmount();
        BigDecimal progress = goal == null || goal.signum() <= 0
                ? BigDecimal.ZERO
                : raised.multiply(BigDecimal.valueOf(100)).divide(goal, 1, RoundingMode.HALF_UP)
                        .min(BigDecimal.valueOf(100));
        return new CampaignResponse(campaign.getId(), campaign.getSlug(), campaign.getTitle(),
                campaign.getShortDescription(), campaign.getDescriptionHtml(), campaign.getCoverImageId(),
                coverUrl, goal, raised, progress, campaign.getCurrency(), campaign.getStartDate(),
                campaign.getEndDate(), campaign.getStatus().name(), campaign.isFeatured(),
                campaign.getSeoTitle(), campaign.getSeoDescription(), campaign.getPublishedAt(),
                campaign.getCreatedAt(), campaign.getUpdatedAt());
    }
}
