package com.ngo.platform.campaign.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public record CampaignRequest(
        @NotBlank @Size(max = 200) String title,
        @Size(max = 500) String shortDescription,
        String descriptionHtml,
        Long coverImageId,
        @NotNull @DecimalMin(value = "1.0", message = "A campaign goal must be positive") BigDecimal goalAmount,
        @Pattern(regexp = "[A-Z]{3}") String currency,
        LocalDate startDate,
        LocalDate endDate,
        boolean featured,
        @Size(max = 200) String seoTitle,
        @Size(max = 320) String seoDescription) {
}
