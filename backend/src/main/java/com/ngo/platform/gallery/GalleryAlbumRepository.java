package com.ngo.platform.gallery;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GalleryAlbumRepository extends JpaRepository<GalleryAlbum, Long> {

    Optional<GalleryAlbum> findBySlugAndDeletedAtIsNull(String slug);
    Optional<GalleryAlbum> findByIdAndDeletedAtIsNull(Long id);
    boolean existsBySlugAndDeletedAtIsNull(String slug);
    List<GalleryAlbum> findAllByDeletedAtIsNullOrderBySortOrderAsc();
    long countByDeletedAtIsNull();
}
