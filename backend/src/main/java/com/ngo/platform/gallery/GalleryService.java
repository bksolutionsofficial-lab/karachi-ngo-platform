package com.ngo.platform.gallery;

import com.ngo.platform.audit.AuditService;
import com.ngo.platform.common.ContentMapper;
import com.ngo.platform.common.SlugUtil;
import com.ngo.platform.common.enums.AuditAction;
import com.ngo.platform.common.enums.AuditModule;
import com.ngo.platform.common.enums.PublishStatus;
import com.ngo.platform.exception.BusinessRuleException;
import com.ngo.platform.exception.ResourceNotFoundException;
import com.ngo.platform.gallery.dto.AddImageRequest;
import com.ngo.platform.gallery.dto.AlbumRequest;
import com.ngo.platform.gallery.dto.AlbumResponse;
import com.ngo.platform.gallery.dto.GalleryImageResponse;
import com.ngo.platform.media.Media;
import com.ngo.platform.media.MediaRepository;
import com.ngo.platform.security.UserPrincipal;
import java.time.Instant;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GalleryService {

    private final GalleryAlbumRepository albumRepository;
    private final GalleryImageRepository imageRepository;
    private final MediaRepository mediaRepository;
    private final ContentMapper contentMapper;
    private final AuditService auditService;

    public GalleryService(GalleryAlbumRepository albumRepository, GalleryImageRepository imageRepository,
                          MediaRepository mediaRepository, ContentMapper contentMapper,
                          AuditService auditService) {
        this.albumRepository = albumRepository;
        this.imageRepository = imageRepository;
        this.mediaRepository = mediaRepository;
        this.contentMapper = contentMapper;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<AlbumResponse> adminList() {
        return albumRepository.findAllByDeletedAtIsNullOrderBySortOrderAsc().stream()
                .map(album -> toResponse(album, false))
                .toList();
    }

    @Transactional(readOnly = true)
    public AlbumResponse get(Long id) {
        return toResponse(require(id), true);
    }

    @Transactional
    public AlbumResponse create(AlbumRequest request, UserPrincipal actor) {
        GalleryAlbum album = new GalleryAlbum(SlugUtil.unique(SlugUtil.slugify(request.title()),
                albumRepository::existsBySlugAndDeletedAtIsNull), request.title().trim());
        album.setDescription(trim(request.description()));
        album.setCoverImageId(request.coverImageId());
        album.setSortOrder(request.sortOrder() == null ? 0 : request.sortOrder());
        albumRepository.save(album);
        auditService.record(AuditAction.CONTENT_CREATED, AuditModule.GALLERY, "GalleryAlbum", album.getId(),
                "Created album " + album.getSlug(), null);
        return toResponse(album, true);
    }

    @Transactional
    public AlbumResponse update(Long id, AlbumRequest request, UserPrincipal actor) {
        GalleryAlbum album = require(id);
        album.setTitle(request.title().trim());
        album.setDescription(trim(request.description()));
        album.setCoverImageId(request.coverImageId());
        if (request.sortOrder() != null) {
            album.setSortOrder(request.sortOrder());
        }
        albumRepository.save(album);
        auditService.record(AuditAction.CONTENT_UPDATED, AuditModule.GALLERY, "GalleryAlbum", id,
                "Updated album " + album.getSlug(), null);
        return toResponse(album, true);
    }

    @Transactional
    public AlbumResponse publish(Long id, boolean publish, UserPrincipal actor) {
        GalleryAlbum album = require(id);
        if (publish && imageRepository.countByAlbumId(id) == 0) {
            throw new BusinessRuleException("Add at least one image before publishing this album");
        }
        album.setStatus(publish ? PublishStatus.PUBLISHED : PublishStatus.DRAFT);
        albumRepository.save(album);
        auditService.record(publish ? AuditAction.CONTENT_PUBLISHED : AuditAction.CONTENT_UNPUBLISHED,
                AuditModule.GALLERY, "GalleryAlbum", id,
                (publish ? "Published " : "Unpublished ") + album.getSlug(), null);
        return toResponse(album, true);
    }

    @Transactional
    public AlbumResponse addImage(Long albumId, AddImageRequest request, UserPrincipal actor) {
        GalleryAlbum album = require(albumId);
        Media media = mediaRepository.findByIdAndDeletedAtIsNull(request.mediaId())
                .orElseThrow(() -> new ResourceNotFoundException("Media", request.mediaId()));
        if (!media.getContentType().startsWith("image/")) {
            throw new BusinessRuleException("Only images can be added to a gallery album");
        }
        int order = request.sortOrder() == null
                ? (int) imageRepository.countByAlbumId(albumId) : request.sortOrder();
        imageRepository.save(new GalleryImage(albumId, media.getId(), trim(request.caption()), order));
        auditService.record(AuditAction.CONTENT_UPDATED, AuditModule.GALLERY, "GalleryAlbum", albumId,
                "Added image to album " + album.getSlug(), null);
        return toResponse(album, true);
    }

    @Transactional
    public void removeImage(Long albumId, Long imageId, UserPrincipal actor) {
        GalleryAlbum album = require(albumId);
        GalleryImage image = imageRepository.findByIdAndAlbumId(imageId, albumId)
                .orElseThrow(() -> new ResourceNotFoundException("Gallery image", imageId));
        imageRepository.delete(image);
        auditService.record(AuditAction.CONTENT_UPDATED, AuditModule.GALLERY, "GalleryAlbum", albumId,
                "Removed image from album " + album.getSlug(), null);
    }

    @Transactional
    public void delete(Long id, UserPrincipal actor) {
        GalleryAlbum album = require(id);
        album.setDeletedAt(Instant.now());
        albumRepository.save(album);
        imageRepository.findByAlbumIdOrderBySortOrderAsc(id).forEach(imageRepository::delete);
        auditService.record(AuditAction.CONTENT_DELETED, AuditModule.GALLERY, "GalleryAlbum", id,
                "Deleted album " + album.getSlug(), null);
    }

    @Transactional(readOnly = true)
    public List<AlbumResponse> publicList() {
        return albumRepository.findAllByDeletedAtIsNullOrderBySortOrderAsc().stream()
                .filter(GalleryAlbum::isPubliclyVisible)
                .map(album -> toResponse(album, true))
                .toList();
    }

    @Transactional(readOnly = true)
    public AlbumResponse publicDetail(String slug) {
        GalleryAlbum album = albumRepository.findBySlugAndDeletedAtIsNull(slug)
                .filter(GalleryAlbum::isPubliclyVisible)
                .orElseThrow(() -> new ResourceNotFoundException("Album", slug));
        return toResponse(album, true);
    }

    @Transactional(readOnly = true)
    public long countAlbums() {
        return albumRepository.countByDeletedAtIsNull();
    }

    private AlbumResponse toResponse(GalleryAlbum album, boolean includeImages) {
        List<GalleryImageResponse> images = includeImages
                ? imageRepository.findByAlbumIdOrderBySortOrderAsc(album.getId()).stream()
                        .map(image -> {
                            Media media = mediaRepository.findById(image.getMediaId()).orElse(null);
                            if (media == null || media.isDeleted()) {
                                return null;
                            }
                            return GalleryImageResponse.from(image, contentMapper.mediaUrl(media.getId()),
                                    media.getAltText());
                        })
                        .filter(java.util.Objects::nonNull)
                        .toList()
                : List.of();
        return AlbumResponse.from(album, contentMapper.mediaUrl(album.getCoverImageId()),
                imageRepository.countByAlbumId(album.getId()), images);
    }

    private GalleryAlbum require(Long id) {
        return albumRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Album", id));
    }

    private static String trim(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
