package com.ngo.platform.media;

import com.ngo.platform.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "media")
public class Media extends BaseEntity {

    public enum Visibility { PUBLIC, PRIVATE }

    @Column(name = "storage_key", nullable = false, unique = true, length = 255)
    private String storageKey;

    @Column(name = "original_filename", nullable = false, length = 255)
    private String originalFilename;

    @Column(name = "content_type", nullable = false, length = 120)
    private String contentType;

    @Column(name = "size_bytes", nullable = false)
    private long sizeBytes;

    @Column(name = "checksum_sha256", nullable = false, length = 64)
    private String checksumSha256;

    @Column
    private Integer width;

    @Column
    private Integer height;

    @Column(name = "alt_text", length = 255)
    private String altText;

    @Column(length = 500)
    private String caption;

    @Column(nullable = false, length = 60)
    private String category = "GENERAL";

    @Column(nullable = false, length = 20)
    @jakarta.persistence.Enumerated(jakarta.persistence.EnumType.STRING)
    private Visibility visibility = Visibility.PUBLIC;

    @Column(name = "storage_provider", nullable = false, length = 30)
    private String storageProvider = "LOCAL";

    @Column(name = "uploaded_by")
    private Long uploadedBy;

    @Column(name = "deleted_at")
    private Instant deletedAt;

    protected Media() {
    }

    public Media(String storageKey, String originalFilename, String contentType, long sizeBytes,
                 String checksumSha256, Integer width, Integer height, String storageProvider, Long uploadedBy) {
        this.storageKey = storageKey;
        this.originalFilename = originalFilename;
        this.contentType = contentType;
        this.sizeBytes = sizeBytes;
        this.checksumSha256 = checksumSha256;
        this.width = width;
        this.height = height;
        this.storageProvider = storageProvider;
        this.uploadedBy = uploadedBy;
    }

    public boolean isDeleted() {
        return deletedAt != null;
    }

    public String getStorageKey() {
        return storageKey;
    }

    public String getOriginalFilename() {
        return originalFilename;
    }

    public String getContentType() {
        return contentType;
    }

    public long getSizeBytes() {
        return sizeBytes;
    }

    public String getChecksumSha256() {
        return checksumSha256;
    }

    public Integer getWidth() {
        return width;
    }

    public Integer getHeight() {
        return height;
    }

    public String getAltText() {
        return altText;
    }

    public void setAltText(String altText) {
        this.altText = altText;
    }

    public String getCaption() {
        return caption;
    }

    public void setCaption(String caption) {
        this.caption = caption;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public Visibility getVisibility() {
        return visibility;
    }

    public void setVisibility(Visibility visibility) {
        this.visibility = visibility;
    }

    public String getStorageProvider() {
        return storageProvider;
    }

    public Long getUploadedBy() {
        return uploadedBy;
    }

    public Instant getDeletedAt() {
        return deletedAt;
    }

    public void setDeletedAt(Instant deletedAt) {
        this.deletedAt = deletedAt;
    }
}
