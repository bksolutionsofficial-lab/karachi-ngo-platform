package com.ngo.platform.gallery.dto;

import com.ngo.platform.gallery.GalleryAlbum;
import java.time.Instant;
import java.util.List;

public record AlbumResponse(
        Long id,
        String slug,
        String title,
        String description,
        Long coverImageId,
        String coverImageUrl,
        String status,
        int sortOrder,
        long imageCount,
        List<GalleryImageResponse> images,
        Instant createdAt,
        Instant updatedAt) {

    public static AlbumResponse from(GalleryAlbum album, String coverUrl, long imageCount,
                                     List<GalleryImageResponse> images) {
        return new AlbumResponse(album.getId(), album.getSlug(), album.getTitle(), album.getDescription(),
                album.getCoverImageId(), coverUrl, album.getStatus().name(), album.getSortOrder(),
                imageCount, images, album.getCreatedAt(), album.getUpdatedAt());
    }
}
