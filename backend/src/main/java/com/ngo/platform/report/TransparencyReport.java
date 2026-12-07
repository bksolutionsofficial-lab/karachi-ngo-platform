package com.ngo.platform.report;

import com.ngo.platform.common.BaseEntity;
import com.ngo.platform.common.enums.PublishStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "transparency_report")
public class TransparencyReport extends BaseEntity {

    public enum Type { ANNUAL_REPORT, FINANCIAL_STATEMENT, AUDIT, POLICY, OTHER }

    @Column(name = "report_type", nullable = false, length = 30)
    @jakarta.persistence.Enumerated(jakarta.persistence.EnumType.STRING)
    private Type reportType;

    @Column(nullable = false, length = 250)
    private String title;

    @Column(length = 1000)
    private String description;

    @Column(name = "document_media_id", nullable = false)
    private Long documentMediaId;

    @Column(name = "period_year")
    private Integer periodYear;

    @Column(nullable = false, length = 20)
    @jakarta.persistence.Enumerated(jakarta.persistence.EnumType.STRING)
    private PublishStatus status = PublishStatus.DRAFT;

    @Column(name = "published_at")
    private Instant publishedAt;

    @Column(name = "download_count", nullable = false)
    private long downloadCount;

    @Column(name = "created_by")
    private Long createdBy;

    @Column(name = "deleted_at")
    private Instant deletedAt;

    protected TransparencyReport() {
    }

    public TransparencyReport(Type reportType, String title, Long documentMediaId, Integer periodYear) {
        this.reportType = reportType;
        this.title = title;
        this.documentMediaId = documentMediaId;
        this.periodYear = periodYear;
    }

    public boolean isPubliclyVisible() { return status == PublishStatus.PUBLISHED && deletedAt == null; }
    public Type getReportType() { return reportType; }
    public void setReportType(Type reportType) { this.reportType = reportType; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public Long getDocumentMediaId() { return documentMediaId; }
    public void setDocumentMediaId(Long documentMediaId) { this.documentMediaId = documentMediaId; }
    public Integer getPeriodYear() { return periodYear; }
    public void setPeriodYear(Integer periodYear) { this.periodYear = periodYear; }
    public PublishStatus getStatus() { return status; }
    public void setStatus(PublishStatus status) { this.status = status; }
    public Instant getPublishedAt() { return publishedAt; }
    public void setPublishedAt(Instant publishedAt) { this.publishedAt = publishedAt; }
    public long getDownloadCount() { return downloadCount; }
    public void incrementDownloads() { this.downloadCount++; }
    public Long getCreatedBy() { return createdBy; }
    public void setCreatedBy(Long createdBy) { this.createdBy = createdBy; }
    public Instant getDeletedAt() { return deletedAt; }
    public void setDeletedAt(Instant deletedAt) { this.deletedAt = deletedAt; }
}
