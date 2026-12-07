package com.ngo.platform.media.dto;

import com.ngo.platform.config.AppProperties;
import com.ngo.platform.media.Media;
import java.time.Instant;

public record MediaResponse(
        Long id,
        String url,
        String originalFilename,
        String contentType,
        long sizeBytes,
        Integer width,
        Integer height,
        String altText,
        String caption,
        String category,
        String visibility,
        Instant createdAt,
        Long uploadedBy) {

    public static MediaResponse from(Media media, AppProperties properties) {
        return new MediaResponse(media.getId(), url(media, properties), media.getOriginalFilename(),
                media.getContentType(), media.getSizeBytes(), media.getWidth(), media.getHeight(),
                media.getAltText(), media.getCaption(), media.getCategory(),
                media.getVisibility().name(), media.getCreatedAt(), media.getUploadedBy());
    }

    public static String url(Media media, AppProperties properties) {
        return properties.storage().publicBaseUrl() + "/" + media.getId() + "/" + media.getStorageKey();
    }
}
