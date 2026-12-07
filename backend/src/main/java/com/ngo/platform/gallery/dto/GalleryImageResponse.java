package com.ngo.platform.gallery.dto;

import com.ngo.platform.gallery.GalleryImage;

public record GalleryImageResponse(
        Long id,
        Long mediaId,
        String url,
        String altText,
        String caption,
        int sortOrder) {

    public static GalleryImageResponse from(GalleryImage image, String url, String altText) {
        return new GalleryImageResponse(image.getId(), image.getMediaId(), url, altText,
                image.getCaption(), image.getSortOrder());
    }
}
