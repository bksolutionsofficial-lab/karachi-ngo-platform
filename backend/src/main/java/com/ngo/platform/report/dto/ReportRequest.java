package com.ngo.platform.report.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ReportRequest(
        @NotBlank @Pattern(regexp = "ANNUAL_REPORT|FINANCIAL_STATEMENT|AUDIT|POLICY|OTHER") String reportType,
        @NotBlank @Size(max = 250) String title,
        @Size(max = 1000) String description,
        @NotNull Long documentMediaId,
        @Min(1990) @Max(2100) Integer periodYear) {
}
