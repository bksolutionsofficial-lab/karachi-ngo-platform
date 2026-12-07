package com.ngo.platform.gallery;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GalleryImageRepository extends JpaRepository<GalleryImage, Long> {

    List<GalleryImage> findByAlbumIdOrderBySortOrderAsc(Long albumId);
    Optional<GalleryImage> findByIdAndAlbumId(Long id, Long albumId);
    long countByAlbumId(Long albumId);
}
