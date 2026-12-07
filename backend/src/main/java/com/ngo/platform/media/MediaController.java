package com.ngo.platform.media;

import com.ngo.platform.common.dto.ApiMessage;
import com.ngo.platform.common.dto.PageResponse;
import com.ngo.platform.media.dto.MediaResponse;
import com.ngo.platform.media.dto.UpdateMediaRequest;
import com.ngo.platform.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/admin/media")
@Tag(name = "Admin — Media", description = "Media library and uploads")
public class MediaController {

    private final MediaService mediaService;

    public MediaController(MediaService mediaService) {
        this.mediaService = mediaService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('VIEW_MEDIA')")
    @Operation(summary = "Browse the media library")
    public ResponseEntity<PageResponse<MediaResponse>> list(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "24") int size) {
        return ResponseEntity.ok(PageResponse.of(mediaService.list(category, q,
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100),
                        Sort.by(Sort.Direction.DESC, "createdAt")))));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('VIEW_MEDIA')")
    @Operation(summary = "Read a media record")
    public ResponseEntity<MediaResponse> get(@PathVariable Long id) {
        return ResponseEntity.ok(mediaService.get(id));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('MANAGE_MEDIA')")
    @Operation(summary = "Upload a file", description = "The payload is content-sniffed; the declared "
            + "content type is only a hint. Allowlisted: " + "PNG, JPEG, WebP, GIF, SVG, PDF, DOCX, XLSX.")
    public ResponseEntity<MediaResponse> upload(@RequestParam("file") MultipartFile file,
                                                @RequestParam(required = false) String category,
                                                @RequestParam(required = false) String altText,
                                                @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(mediaService.upload(file, category, altText, actor));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('MANAGE_MEDIA')")
    @Operation(summary = "Update alt text, caption, category or visibility")
    public ResponseEntity<MediaResponse> update(@PathVariable Long id,
                                                @Valid @RequestBody UpdateMediaRequest request) {
        return ResponseEntity.ok(mediaService.update(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('MANAGE_MEDIA')")
    @Operation(summary = "Delete a media record", description = "Refused when published content still references it.")
    public ResponseEntity<ApiMessage> delete(@PathVariable Long id) {
        if (mediaService.isReferenced(id)) {
            throw new com.ngo.platform.exception.BusinessRuleException(
                    "This file is still used by published content. Remove those references first.");
        }
        mediaService.delete(id);
        return ResponseEntity.ok(ApiMessage.of("Media deleted"));
    }
}
