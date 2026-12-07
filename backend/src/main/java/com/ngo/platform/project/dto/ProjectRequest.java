package com.ngo.platform.project.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public record ProjectRequest(
        @Size(max = 200) @jakarta.validation.constraints.NotBlank String title,
        Long categoryId,
        Long programId,
        @Size(max = 500) String shortDescription,
        String descriptionHtml,
        Long coverImageId,
        @Size(max = 160) String location,
        @Pattern(regexp = "PLANNED|ACTIVE|COMPLETED|ON_HOLD") String status,
        LocalDate startDate,
        LocalDate endDate,
        @DecimalMin("0.0") BigDecimal budgetAmount,
        @DecimalMin("0.0") BigDecimal spentAmount,
        @PositiveOrZero Integer beneficiaryCount,
        boolean featured,
        @Size(max = 200) String seoTitle,
        @Size(max = 320) String seoDescription) {
}
