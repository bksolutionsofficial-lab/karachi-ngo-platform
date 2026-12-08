package com.ngo.platform.cms;

import com.ngo.platform.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "homepage_section")
public class HomepageSection extends BaseEntity {

    @Column(name = "section_key", nullable = false, unique = true, length = 60)
    private String sectionKey;

    @Column(name = "section_type", nullable = false, length = 40)
    private String sectionType;

    @Column(length = 200)
    private String title;

    @Column(length = 300)
    private String subtitle;

    @Column(columnDefinition = "text")
    private String body;

    @Column(name = "image_id")
    private Long imageId;

    @Column(name = "cta_label", length = 80)
    private String ctaLabel;

    @Column(name = "cta_url", length = 300)
    private String ctaUrl;

    @Column(name = "secondary_cta_label", length = 80)
    private String secondaryCtaLabel;

    @Column(name = "secondary_cta_url", length = 300)
    private String secondaryCtaUrl;

    /** Per-section presentation options (JSONB). */
    @org.hibernate.annotations.JdbcTypeCode(org.hibernate.type.SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private String settings;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @Column(nullable = false)
    private boolean enabled = true;

    protected HomepageSection() {
    }

    public String getSectionKey() {
        return sectionKey;
    }

    /**
     * Set on creation only. {@code section_key} is unique and used as a stable identifier;
     * changing it on an existing row would break anything that refers to the section by key.
     * The admin API does not expose this field for update.
     */
    public void setSectionKey(String sectionKey) {
        this.sectionKey = sectionKey;
    }

    public String getSectionType() {
        return sectionType;
    }

    /**
     * Set on creation only, for the same reason as the key: the type decides how the section
     * renders, and changing it after the fact would rebuild the row into a different thing.
     */
    public void setSectionType(String sectionType) {
        this.sectionType = sectionType;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getSubtitle() {
        return subtitle;
    }

    public void setSubtitle(String subtitle) {
        this.subtitle = subtitle;
    }

    public String getBody() {
        return body;
    }

    public void setBody(String body) {
        this.body = body;
    }

    public Long getImageId() {
        return imageId;
    }

    public void setImageId(Long imageId) {
        this.imageId = imageId;
    }

    public String getCtaLabel() {
        return ctaLabel;
    }

    public void setCtaLabel(String ctaLabel) {
        this.ctaLabel = ctaLabel;
    }

    public String getCtaUrl() {
        return ctaUrl;
    }

    public void setCtaUrl(String ctaUrl) {
        this.ctaUrl = ctaUrl;
    }

    public String getSecondaryCtaLabel() {
        return secondaryCtaLabel;
    }

    public void setSecondaryCtaLabel(String secondaryCtaLabel) {
        this.secondaryCtaLabel = secondaryCtaLabel;
    }

    public String getSecondaryCtaUrl() {
        return secondaryCtaUrl;
    }

    public void setSecondaryCtaUrl(String secondaryCtaUrl) {
        this.secondaryCtaUrl = secondaryCtaUrl;
    }

    public String getSettings() {
        return settings;
    }

    public void setSettings(String settings) {
        this.settings = settings;
    }

    public int getSortOrder() {
        return sortOrder;
    }

    public void setSortOrder(int sortOrder) {
        this.sortOrder = sortOrder;
    }

    public boolean isEnabled() {
        return enabled;
    }

    public void setEnabled(boolean enabled) {
        this.enabled = enabled;
    }
}
