package com.ngo.platform.report.dto;

import com.ngo.platform.report.TransparencyReport;
import java.time.Instant;

public record ReportResponse(
        Long id,
        String reportType,
        String title,
        String description,
        Long documentMediaId,
        String documentUrl,
        String documentFilename,
        long documentSizeBytes,
        Integer periodYear,
        String status,
        Instant publishedAt,
        long downloadCount,
        Instant createdAt,
        Instant updatedAt) {

    public static ReportResponse from(TransparencyReport report, String documentUrl, String filename,
                                      long sizeBytes) {
        return new ReportResponse(report.getId(), report.getReportType().name(), report.getTitle(),
                report.getDescription(), report.getDocumentMediaId(), documentUrl, filename, sizeBytes,
                report.getPeriodYear(), report.getStatus().name(), report.getPublishedAt(),
                report.getDownloadCount(), report.getCreatedAt(), report.getUpdatedAt());
    }
}
