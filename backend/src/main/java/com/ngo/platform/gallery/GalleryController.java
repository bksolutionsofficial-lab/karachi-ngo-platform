package com.ngo.platform.gallery;

import com.ngo.platform.common.dto.ApiMessage;
import com.ngo.platform.gallery.dto.AddImageRequest;
import com.ngo.platform.gallery.dto.AlbumRequest;
import com.ngo.platform.gallery.dto.AlbumResponse;
import com.ngo.platform.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/gallery")
@Tag(name = "Admin — Gallery", description = "Gallery albums and images")
public class GalleryController {

    private final GalleryService galleryService;

    public GalleryController(GalleryService galleryService) {
        this.galleryService = galleryService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('VIEW_GALLERY')")
    public ResponseEntity<List<AlbumResponse>> list() {
        return ResponseEntity.ok(galleryService.adminList());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('VIEW_GALLERY')")
    public ResponseEntity<AlbumResponse> get(@PathVariable Long id) {
        return ResponseEntity.ok(galleryService.get(id));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('MANAGE_GALLERY')")
    public ResponseEntity<AlbumResponse> create(@Valid @RequestBody AlbumRequest request,
                                                @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(galleryService.create(request, actor));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('MANAGE_GALLERY')")
    public ResponseEntity<AlbumResponse> update(@PathVariable Long id,
                                                @Valid @RequestBody AlbumRequest request,
                                                @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(galleryService.update(id, request, actor));
    }

    @PostMapping("/{id}/publish")
    @PreAuthorize("hasAuthority('MANAGE_GALLERY')")
    public ResponseEntity<AlbumResponse> publish(@PathVariable Long id,
                                                 @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(galleryService.publish(id, true, actor));
    }

    @PostMapping("/{id}/unpublish")
    @PreAuthorize("hasAuthority('MANAGE_GALLERY')")
    public ResponseEntity<AlbumResponse> unpublish(@PathVariable Long id,
                                                   @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(galleryService.publish(id, false, actor));
    }

    @PostMapping("/{id}/images")
    @PreAuthorize("hasAuthority('MANAGE_GALLERY')")
    @Operation(summary = "Attach an uploaded media item to the album")
    public ResponseEntity<AlbumResponse> addImage(@PathVariable Long id,
                                                  @Valid @RequestBody AddImageRequest request,
                                                  @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(galleryService.addImage(id, request, actor));
    }

    @DeleteMapping("/{id}/images/{imageId}")
    @PreAuthorize("hasAuthority('MANAGE_GALLERY')")
    public ResponseEntity<ApiMessage> removeImage(@PathVariable Long id, @PathVariable Long imageId,
                                                  @AuthenticationPrincipal UserPrincipal actor) {
        galleryService.removeImage(id, imageId, actor);
        return ResponseEntity.ok(ApiMessage.of("Image removed"));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('MANAGE_GALLERY')")
    public ResponseEntity<ApiMessage> delete(@PathVariable Long id,
                                             @AuthenticationPrincipal UserPrincipal actor) {
        galleryService.delete(id, actor);
        return ResponseEntity.ok(ApiMessage.of("Album deleted"));
    }
}
