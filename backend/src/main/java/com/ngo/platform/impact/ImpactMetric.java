package com.ngo.platform.impact;

import com.ngo.platform.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;

/**
 * A headline number shown on the public site — "students supported", "schools reached".
 *
 * <p>This is an editorial claim, not a computed aggregate, and it is stored with its own
 * provenance: {@code source} says where the figure came from, {@code verifiedOn} says when it was
 * last checked against that source. The public endpoint only returns metrics that are both
 * published and sourced, so a number cannot reach the homepage until a person has stood behind it.
 *
 * <p>Why not derive these from the programme and project tables? Because counting published
 * projects answers a different question. "Four active projects" is true and defensible; "1,200
 * students supported" is a claim about children, and it can only come from a register somebody
 * actually kept.
 */
@Entity
@Table(name = "impact_metric")
public class ImpactMetric extends BaseEntity {

    @Column(name = "metric_key", nullable = false, length = 60)
    private String metricKey;

    @Column(nullable = false, length = 120)
    private String label;

    @Column(nullable = false)
    private long value;

    @Column(length = 40)
    private String unit;

    @Column(length = 320)
    private String description;

    @Column(length = 240)
    private String source;

    @Column(name = "verified_on")
    private LocalDate verifiedOn;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @Column(nullable = false)
    private boolean published;

    @Column(name = "created_by")
    private Long createdBy;

    @Column(name = "updated_by")
    private Long updatedBy;

    @Column(name = "deleted_at")
    private Instant deletedAt;

    protected ImpactMetric() {
    }

    public ImpactMetric(String metricKey, String label, long value) {
        this.metricKey = metricKey;
        this.label = label;
        this.value = value;
    }

    /**
     * A metric may appear publicly only when an editor has published it <em>and</em> recorded
     * where the number came from. Both halves are required: publishing without a source would
     * put an unsourced figure in front of donors.
     */
    public boolean isPubliclyVisible() {
        return published
                && deletedAt == null
                && source != null
                && !source.isBlank()
                && value > 0;
    }

    // ---- getters / setters ----

    public String getMetricKey() {
        return metricKey;
    }

    public void setMetricKey(String metricKey) {
        this.metricKey = metricKey;
    }

    public String getLabel() {
        return label;
    }

    public void setLabel(String label) {
        this.label = label;
    }

    public long getValue() {
        return value;
    }

    public void setValue(long value) {
        this.value = value;
    }

    public String getUnit() {
        return unit;
    }

    public void setUnit(String unit) {
        this.unit = unit;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getSource() {
        return source;
    }

    public void setSource(String source) {
        this.source = source;
    }

    public LocalDate getVerifiedOn() {
        return verifiedOn;
    }

    public void setVerifiedOn(LocalDate verifiedOn) {
        this.verifiedOn = verifiedOn;
    }

    public int getSortOrder() {
        return sortOrder;
    }

    public void setSortOrder(int sortOrder) {
        this.sortOrder = sortOrder;
    }

    public boolean isPublished() {
        return published;
    }

    public void setPublished(boolean published) {
        this.published = published;
    }

    public Long getCreatedBy() {
        return createdBy;
    }

    public void setCreatedBy(Long createdBy) {
        this.createdBy = createdBy;
    }

    public Long getUpdatedBy() {
        return updatedBy;
    }

    public void setUpdatedBy(Long updatedBy) {
        this.updatedBy = updatedBy;
    }

    public Instant getDeletedAt() {
        return deletedAt;
    }

    public void setDeletedAt(Instant deletedAt) {
        this.deletedAt = deletedAt;
    }
}
