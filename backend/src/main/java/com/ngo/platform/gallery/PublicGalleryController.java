package com.ngo.platform.gallery;

import com.ngo.platform.gallery.dto.AlbumResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/public/gallery")
@Tag(name = "Public — Gallery")
public class PublicGalleryController {

    private final GalleryService galleryService;

    public PublicGalleryController(GalleryService galleryService) {
        this.galleryService = galleryService;
    }

    @GetMapping
    public ResponseEntity<List<AlbumResponse>> list() {
        return ResponseEntity.ok(galleryService.publicList());
    }

    @GetMapping("/{slug}")
    public ResponseEntity<AlbumResponse> detail(@PathVariable String slug) {
        return ResponseEntity.ok(galleryService.publicDetail(slug));
    }
}
